import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { aujourdhui, diffJours } from '../middlewares/scope.js';

const router = Router();
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const must = ({ data, error }) => { if (error) throw error; return data; };
const byId = (rows) => Object.fromEntries((rows || []).map((r) => [r.id, r]));
const statutDe = (p, today) => (p.date_fin < today ? 'terminee' : p.date_debut > today ? 'a_venir' : 'en_cours');

async function chevauchement(utilisateurId, debut, fin, ignoreId) {
  let q = supabaseAdmin.from('permanences').select('id')
    .eq('utilisateur_id', utilisateurId).lte('date_debut', fin).gte('date_fin', debut);
  if (ignoreId) q = q.neq('id', ignoreId);
  return (must(await q)).length > 0;
}

function validerDates(debut, fin) {
  if (!DATE.test(debut || '') || !DATE.test(fin || '')) return 'Dates invalides (format AAAA-MM-JJ)';
  if (fin < debut) return 'La date de fin doit être après la date de début';
  return null;
}

/* ===== Mes permanences (gérant connecté) ===== */
router.get('/ma-permanence', authenticate, asyncHandler(async (req, res) => {
  const today = aujourdhui();
  const perms = must(await supabaseAdmin.from('permanences').select('*')
    .eq('utilisateur_id', req.user.id).order('date_debut'));
  const releves = must(await supabaseAdmin.from('releves').select('permanence_id').eq('utilisateur_id', req.user.id));
  const envoyees = new Set(releves.map((r) => r.permanence_id));
  const bats = byId(must(await supabaseAdmin.from('batiments').select('id, nom')));

  const enrichir = (p) => p && ({
    ...p,
    batiment_nom: bats[p.batiment_id]?.nom ?? '—',
    jours_restants: diffJours(today, p.date_fin) + 1,
    releve_envoyee: envoyees.has(p.id)
  });

  const active = perms.find((p) => statutDe(p, today) === 'en_cours');
  const prochaine = perms.find((p) => statutDe(p, today) === 'a_venir');
  // dernière permanence terminée (≤ 14 jours) dont la relève n'a pas été envoyée
  const aRelever = [...perms].reverse().find((p) =>
    statutDe(p, today) === 'terminee' && diffJours(p.date_fin, today) <= 14 && !envoyees.has(p.id));

  res.json({ active: enrichir(active) ?? null, prochaine: enrichir(prochaine) ?? null, a_relever: enrichir(aRelever) ?? null });
}));

/* ===== Relèves ===== */
router.get('/releves', authenticate, authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  let q = supabaseAdmin.from('releves').select('*').order('created_at', { ascending: false });
  if (req.query.non_lus === '1') q = q.eq('lu_par_admin', false);
  const releves = must(await q);

  const [users, bats, perms] = await Promise.all([
    supabaseAdmin.from('utilisateurs').select('id, nom'),
    supabaseAdmin.from('batiments').select('id, nom'),
    supabaseAdmin.from('permanences').select('id, date_debut, date_fin')
  ]).then((r) => r.map((x) => byId(must(x))));

  res.json(releves.map((r) => ({
    ...r,
    gerant_nom: users[r.utilisateur_id]?.nom ?? '—',
    batiment_nom: bats[r.batiment_id]?.nom ?? '—',
    date_debut: perms[r.permanence_id]?.date_debut ?? null,
    date_fin: perms[r.permanence_id]?.date_fin ?? null
  })));
}));

router.post('/releves', authenticate, authorize('gestionnaire'), asyncHandler(async (req, res) => {
  const { permanence_id, resume, problemes } = req.body;
  if (!permanence_id || !resume || String(resume).trim().length < 5) {
    return res.status(400).json({ error: 'Décrivez brièvement votre permanence (5 caractères minimum)' });
  }

  const { data: perm } = await supabaseAdmin.from('permanences').select('*').eq('id', permanence_id).maybeSingle();
  if (!perm || perm.utilisateur_id !== req.user.id) {
    return res.status(403).json({ error: "Cette permanence n'est pas la vôtre" });
  }
  if (perm.date_debut > aujourdhui()) {
    return res.status(400).json({ error: "Cette permanence n'a pas encore commencé" });
  }

  const { data: deja } = await supabaseAdmin.from('releves').select('id').eq('permanence_id', permanence_id).maybeSingle();
  if (deja) return res.status(409).json({ error: 'Vous avez déjà envoyé votre relève pour cette permanence' });

  const { data, error } = await supabaseAdmin.from('releves').insert({
    permanence_id, utilisateur_id: req.user.id, batiment_id: perm.batiment_id,
    resume: String(resume).trim(), problemes: problemes ? String(problemes).trim() : null
  }).select().single();
  if (error) throw error;
  res.status(201).json(data);
}));

router.patch('/releves/:id/lu', authenticate, authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('releves')
    .update({ lu_par_admin: true }).eq('id', req.params.id).select().single();
  if (error) throw error;
  res.json(data);
}));

/* ===== Planning des permanences (admin) ===== */
router.get('/', authenticate, authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const today = aujourdhui();
  const perms = must(await supabaseAdmin.from('permanences').select('*').order('date_debut', { ascending: false }));
  const [users, bats, rels] = await Promise.all([
    supabaseAdmin.from('utilisateurs').select('id, nom, email'),
    supabaseAdmin.from('batiments').select('id, nom'),
    supabaseAdmin.from('releves').select('id, permanence_id')
  ]);
  const U = byId(must(users)); const B = byId(must(bats));
  const R = Object.fromEntries(must(rels).map((r) => [r.permanence_id, r.id]));

  res.json(perms.map((p) => ({
    ...p,
    statut: statutDe(p, today),
    gerant_nom: U[p.utilisateur_id]?.nom ?? '—',
    gerant_email: U[p.utilisateur_id]?.email ?? '',
    batiment_nom: B[p.batiment_id]?.nom ?? '—',
    releve_id: R[p.id] ?? null
  })));
}));

router.post('/', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { utilisateur_id, batiment_id, date_debut, date_fin, note } = req.body;
  if (!utilisateur_id || !batiment_id) return res.status(400).json({ error: 'Gérant et bâtiment requis' });
  const err = validerDates(date_debut, date_fin);
  if (err) return res.status(400).json({ error: err });

  const { data: user } = await supabaseAdmin.from('utilisateurs').select('role, actif').eq('id', utilisateur_id).maybeSingle();
  if (!user || user.role !== 'gestionnaire') return res.status(400).json({ error: 'Cet utilisateur n\'est pas un gérant de bâtiment' });
  if (!user.actif) return res.status(400).json({ error: 'Ce compte est désactivé' });

  const { data: bat } = await supabaseAdmin.from('batiments').select('id').eq('id', batiment_id).maybeSingle();
  if (!bat) return res.status(400).json({ error: 'Bâtiment introuvable' });

  if (await chevauchement(utilisateur_id, date_debut, date_fin)) {
    return res.status(409).json({ error: 'Ce gérant a déjà une permanence sur cette période' });
  }

  const { data, error } = await supabaseAdmin.from('permanences')
    .insert({ utilisateur_id, batiment_id, date_debut, date_fin, note: note || null }).select().single();
  if (error) throw error;
  res.status(201).json(data);
}));

router.patch('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { data: cur } = await supabaseAdmin.from('permanences').select('*').eq('id', req.params.id).maybeSingle();
  if (!cur) return res.status(404).json({ error: 'Permanence introuvable' });

  const merged = {
    utilisateur_id: req.body.utilisateur_id ?? cur.utilisateur_id,
    batiment_id: req.body.batiment_id ?? cur.batiment_id,
    date_debut: req.body.date_debut ?? cur.date_debut,
    date_fin: req.body.date_fin ?? cur.date_fin,
    note: req.body.note !== undefined ? (req.body.note || null) : cur.note
  };
  const err = validerDates(merged.date_debut, merged.date_fin);
  if (err) return res.status(400).json({ error: err });
  if (await chevauchement(merged.utilisateur_id, merged.date_debut, merged.date_fin, cur.id)) {
    return res.status(409).json({ error: 'Ce gérant a déjà une permanence sur cette période' });
  }

  const { data, error } = await supabaseAdmin.from('permanences').update(merged).eq('id', cur.id).select().single();
  if (error) throw error;
  res.json(data);
}));

router.delete('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('permanences').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ message: 'Permanence supprimée' });
}));

export default router;

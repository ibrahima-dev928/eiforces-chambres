import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { diffJours } from '../middlewares/scope.js';

const router = Router();
const must = ({ data, error }) => { if (error) throw error; return data; };
const byId = (rows) => Object.fromEntries((rows || []).map((r) => [r.id, r]));

// Seuls ces champs sont acceptés (le reste de la requête est ignoré)
const CHAMPS = ['matricule', 'nom', 'prenom', 'date_naissance', 'sexe', 'nationalite', 'telephone', 'email', 'promotion', 'stage', 'specialite', 'photo_url', 'statut', 'grade'];
const OBLIGATOIRES = ['matricule', 'nom', 'prenom'];

function nettoyer(body) {
  const out = {};
  for (const k of CHAMPS) {
    if (body[k] === undefined) continue;
    const v = typeof body[k] === 'string' ? body[k].trim() : body[k];
    out[k] = v === '' ? null : v;
  }
  if ('statut' in out && out.statut === null) out.statut = 'actif';
  if (out.nationalite && out.nationalite.length > 60) out.nationalite = out.nationalite.slice(0, 60);
  return out;
}

function erreurBase(error, res) {
  if (error.code === '23505') return res.status(409).json({ error: 'Ce matricule existe déjà' });
  if (error.code === '23514') return res.status(400).json({ error: 'Une valeur n\'est pas autorisée (sexe M ou F, statut actif, sorti ou suspendu)' });
  throw error;
}

/** Liste, avec le logement actuel de chaque stagiaire */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('stagiaires').select('*');
  if (req.query.statut) query = query.eq('statut', req.query.statut);
  if (req.query.promotion) query = query.eq('promotion', req.query.promotion);
  if (req.query.stage) query = query.eq('stage', req.query.stage);
  if (req.query.nationalite) query = query.eq('nationalite', req.query.nationalite);
  const q = String(req.query.q || '').replace(/[,()%*\\]/g, ' ').trim();
  if (q) {
    query = query.or(`nom.ilike.%${q}%,prenom.ilike.%${q}%,matricule.ilike.%${q}%,nationalite.ilike.%${q}%,grade.ilike.%${q}%,stage.ilike.%${q}%`);
  }
  const stagiaires = must(await query.order('nom'));

  const [affs, chambres, bats] = await Promise.all([
    supabaseAdmin.from('affectations').select('stagiaire_id, chambre_id').eq('statut', 'active'),
    supabaseAdmin.from('chambres').select('id, numero, batiment_id'),
    supabaseAdmin.from('batiments').select('id, nom')
  ]).then((r) => r.map(must));
  const C = byId(chambres); const B = byId(bats);
  const logement = {};
  for (const a of affs) {
    const c = C[a.chambre_id];
    if (c) logement[a.stagiaire_id] = { chambre_id: c.id, chambre_numero: c.numero, batiment_nom: B[c.batiment_id]?.nom ?? '—' };
  }

  res.json(stagiaires.map((s) => ({ ...s, logement_actuel: logement[s.id] ?? null })));
}));

/** Répartition des stagiaires par nationalité */
router.get('/nationalites', authenticate, asyncHandler(async (req, res) => {
  const rows = must(await supabaseAdmin.from('stagiaires').select('nationalite'));
  const compte = {};
  let sans = 0;
  for (const r of rows) {
    if (!r.nationalite) { sans += 1; continue; }
    compte[r.nationalite] = (compte[r.nationalite] || 0) + 1;
  }
  const nationalites = Object.entries(compte)
    .map(([nationalite, total]) => ({ nationalite, total }))
    .sort((a, b) => b.total - a.total || a.nationalite.localeCompare(b.nationalite, 'fr'));
  res.json({ total: rows.length, sans_nationalite: sans, nationalites });
}));

/** Répartition des stagiaires par stage */
router.get('/stages', authenticate, asyncHandler(async (req, res) => {
  const rows = must(await supabaseAdmin.from('stagiaires').select('stage'));
  const compte = {};
  let sans = 0;
  for (const r of rows) {
    if (!r.stage) { sans += 1; continue; }
    compte[r.stage] = (compte[r.stage] || 0) + 1;
  }
  const stages = Object.entries(compte)
    .map(([stage, total]) => ({ stage, total }))
    .sort((a, b) => a.stage.localeCompare(b.stage, 'fr'));
  res.json({ total: rows.length, sans_stage: sans, stages });
}));

// ============================================================
// ✅ Recherche rapide pour le dashboard
// ⚠️ DOIT être placée AVANT /:id et /:id/historique
// ============================================================
router.get('/recherche-rapide', authenticate, asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').replace(/[,()%*\\]/g, ' ').trim();
  if (q.length < 2) {
    return res.json({ stagiaires: [] });
  }

  const { data: stagiaires, error } = await supabaseAdmin
    .from('stagiaires')
    .select('*')
    .or(`nom.ilike.%${q}%,prenom.ilike.%${q}%,matricule.ilike.%${q}%,grade.ilike.%${q}%,stage.ilike.%${q}%,nationalite.ilike.%${q}%`)
    .order('nom')
    .limit(20);

  if (error) throw error;

  const ids = (stagiaires || []).map((s) => s.id);
  let logements = {};
  if (ids.length > 0) {
    const [affs, chambres, bats] = await Promise.all([
      supabaseAdmin.from('affectations').select('stagiaire_id, chambre_id, date_debut').eq('statut', 'active').in('stagiaire_id', ids),
      supabaseAdmin.from('chambres').select('id, numero, etage, batiment_id'),
      supabaseAdmin.from('batiments').select('id, nom, code')
    ]).then((r) => r.map(must));

    const C = byId(chambres); const B = byId(bats);
    for (const a of affs) {
      const c = C[a.chambre_id];
      if (c) {
        logements[a.stagiaire_id] = {
          chambre_id: c.id,
          chambre_numero: c.numero,
          chambre_etage: c.etage,
          batiment_nom: B[c.batiment_id]?.nom ?? '—',
          batiment_code: B[c.batiment_id]?.code ?? '—',
          date_affectation: a.date_debut
        };
      }
    }
  }

  const resultat = (stagiaires || []).map((s) => ({
    ...s,
    logement_actuel: logements[s.id] ?? null
  }));

  res.json({ stagiaires: resultat });
}));

/**
 * Fiche complète : logement actuel + chambres précédentes
 */
router.get('/:id/historique', authenticate, asyncHandler(async (req, res) => {
  const { data: stagiaire } = await supabaseAdmin.from('stagiaires').select('*').eq('id', req.params.id).maybeSingle();
  if (!stagiaire) return res.status(404).json({ error: 'Stagiaire introuvable' });

  const affs = must(await supabaseAdmin.from('affectations').select('*')
    .eq('stagiaire_id', stagiaire.id).order('date_debut', { ascending: false }));

  const idsChambres = [...new Set(affs.map((a) => a.chambre_id))];
  const chambres = idsChambres.length
    ? byId(must(await supabaseAdmin.from('chambres').select('id, numero, etage, type, capacite_lits, batiment_id, photo_url').in('id', idsChambres)))
    : {};
  const idsBats = [...new Set(Object.values(chambres).map((c) => c.batiment_id))];
  const bats = idsBats.length ? byId(must(await supabaseAdmin.from('batiments').select('id, nom, type').in('id', idsBats))) : {};

  const decrire = (a) => {
    const c = chambres[a.chambre_id];
    return {
      affectation_id: a.id,
      date_debut: a.date_debut,
      date_fin: a.date_fin,
      duree_jours: a.date_fin && a.date_debut ? diffJours(a.date_debut, a.date_fin) + 1 : null,
      chambre: c ? { id: c.id, numero: c.numero, etage: c.etage, type: c.type, capacite_lits: c.capacite_lits, photo_url: c.photo_url } : null,
      batiment: c ? (bats[c.batiment_id] ?? null) : null
    };
  };

  const active = affs.find((a) => a.statut === 'active');
  let logement_actuel = null;
  if (active) {
    const base = decrire(active);
    const lignes = must(await supabaseAdmin.from('affectations').select('stagiaire_id, date_debut')
      .eq('chambre_id', active.chambre_id).eq('statut', 'active'));
    const ids = [...new Set(lignes.map((l) => l.stagiaire_id))];
    const personnes = byId(must(await supabaseAdmin.from('stagiaires')
      .select('id, nom, prenom, grade, matricule, nationalite, sexe, promotion, stage, specialite, statut').in('id', ids)));
    const occupants = lignes
      .map((l) => ({ ...(personnes[l.stagiaire_id] || { id: l.stagiaire_id, nom: '—', prenom: '' }), date_debut: l.date_debut, est_lui: l.stagiaire_id === stagiaire.id }))
      .sort((a, b) => String(a.date_debut).localeCompare(String(b.date_debut)) || String(a.nom).localeCompare(String(b.nom), 'fr'));
    const capacite = base.chambre?.capacite_lits ?? occupants.length;
    logement_actuel = { ...base, occupants, lits_libres: Math.max(0, capacite - occupants.length) };
  }

  const precedentes = affs.filter((a) => a.statut !== 'active').map(decrire);
  res.json({
    stagiaire,
    logement_actuel,
    precedentes,
    nb_chambres: idsChambres.length,
    nb_affectations: affs.length
  });
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const { data: stagiaire, error } = await supabaseAdmin
    .from('stagiaires').select('*').eq('id', req.params.id).single();
  if (error || !stagiaire) return res.status(404).json({ error: 'Stagiaire introuvable' });

  const { data: affectations } = await supabaseAdmin
    .from('affectations')
    .select(`
      id, date_debut, date_fin, statut, lit_id,
      chambres (id, numero, batiments (nom))
    `)
    .eq('stagiaire_id', req.params.id)
    .order('date_debut', { ascending: false });

  res.json({ ...stagiaire, affectations: affectations || [] });
}));

router.post('/', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const donnees = nettoyer(req.body);
  if (OBLIGATOIRES.some((k) => !donnees[k])) {
    return res.status(400).json({ error: 'matricule, nom et prenom requis' });
  }
  const { data, error } = await supabaseAdmin.from('stagiaires').insert(donnees).select().single();
  if (error) return erreurBase(error, res);
  res.status(201).json(data);
}));

router.put('/:id', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const donnees = nettoyer(req.body);
  if (OBLIGATOIRES.some((k) => k in donnees && !donnees[k])) {
    return res.status(400).json({ error: 'matricule, nom et prenom ne peuvent pas être vides' });
  }
  if (!Object.keys(donnees).length) return res.status(400).json({ error: 'Rien à modifier' });
  const { data, error } = await supabaseAdmin.from('stagiaires').update(donnees).eq('id', req.params.id).select().single();
  if (error) return erreurBase(error, res);
  res.json(data);
}));

router.delete('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('stagiaires').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
}));

export default router;
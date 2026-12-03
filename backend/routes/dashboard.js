import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { ETATS_CHAMBRE } from '../config/constants.js';
import { aujourdhui, batimentActif, diffJours } from '../middlewares/scope.js';

const router = Router();
const must = ({ data, error }) => { if (error) throw error; return data; };

const count = (table, filter) => {
  let q = supabaseAdmin.from(table).select('*', { count: 'exact', head: true });
  if (filter) q = q.eq(filter[0], filter[1]);
  return q.then(({ count: c, error }) => {
    if (error) throw error;
    return c ?? 0;
  });
};

/** Chiffres globaux (ancienne version, conservée) */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const [batiments, chambres, stagiaires, disponibles, occupees, renovation, horsService,
         affectationsActives, signalementsOuverts, renovationsEnCours] = await Promise.all([
    count('batiments'),
    count('chambres'),
    count('stagiaires'),
    count('chambres', ['etat', ETATS_CHAMBRE.DISPONIBLE]),
    count('chambres', ['etat', ETATS_CHAMBRE.OCCUPEE]),
    count('chambres', ['etat', ETATS_CHAMBRE.RENOVATION]),
    count('chambres', ['etat', ETATS_CHAMBRE.HORS_SERVICE]),
    count('affectations', ['statut', 'active']),
    count('signalements', ['statut', 'ouvert']),
    count('renovations', ['statut', 'en_cours'])
  ]);

  res.json({
    totaux: { batiments, chambres, stagiaires },
    chambres: { disponibles, occupees, renovation, hors_service: horsService },
    affectations_actives: affectationsActives,
    signalements_ouverts: signalementsOuverts,
    renovations_en_cours: renovationsEnCours,
    taux_occupation: chambres ? Math.round((occupees / chambres) * 100) : 0
  });
}));

/**
 * Détail par bâtiment, avec les gérants en permanence.
 * Un gérant ne reçoit que le bâtiment de sa permanence en cours.
 */
router.get('/details', authenticate, asyncHandler(async (req, res) => {
  const today = aujourdhui();
  const estGerant = req.user.role === 'gestionnaire';
  const mine = estGerant ? await batimentActif(req.user.id) : null;

  const [bats, chambres, perms, users, aff, sig, ren] = (await Promise.all([
    supabaseAdmin.from('batiments').select('id, nom, type, photo_url').order('nom'),
    supabaseAdmin.from('chambres').select('id, numero, batiment_id, etat, capacite_lits'),
    supabaseAdmin.from('permanences').select('*').gte('date_fin', today).order('date_debut'),
    supabaseAdmin.from('utilisateurs').select('id, nom'),
    supabaseAdmin.from('affectations').select('chambre_id').eq('statut', 'active'),
    supabaseAdmin.from('signalements').select('chambre_id').eq('statut', 'ouvert'),
    supabaseAdmin.from('renovations').select('chambre_id').eq('statut', 'en_cours')
  ])).map(must);

  const nomDe = Object.fromEntries(users.map((u) => [u.id, u.nom]));
  const perimetre = bats.filter((b) => !estGerant || b.id === mine);

  const batiments = perimetre.map((b) => {
    const ch = chambres
      .filter((c) => c.batiment_id === b.id)
      .sort((x, y) => String(x.numero).localeCompare(String(y.numero), 'fr', { numeric: true }));
    const n = (etat) => ch.filter((c) => c.etat === etat).length;

    const gerants = perms
      .filter((p) => p.batiment_id === b.id && p.date_debut <= today && p.date_fin >= today)
      .map((p) => ({
        permanence_id: p.id, utilisateur_id: p.utilisateur_id, nom: nomDe[p.utilisateur_id] ?? '—',
        date_debut: p.date_debut, date_fin: p.date_fin, jours_restants: diffJours(today, p.date_fin) + 1
      }));
    const suivante = perms.find((p) => p.batiment_id === b.id && p.date_debut > today);

    return {
      ...b,
      chambres: ch,
      total: ch.length,
      lits: ch.reduce((s, c) => s + (Number(c.capacite_lits) || 0), 0),
      occupees: n('occupee'),
      disponibles: n('disponible'),
      renovation: n('renovation'),
      hors_service: n('hors_service'),
      gerants,
      prochaine: suivante
        ? { nom: nomDe[suivante.utilisateur_id] ?? '—', date_debut: suivante.date_debut, date_fin: suivante.date_fin }
        : null
    };
  });

  const ids = new Set(batiments.flatMap((b) => b.chambres.map((c) => c.id)));
  const dans = (rows) => rows.filter((r) => ids.has(r.chambre_id)).length;
  const total = batiments.reduce((s, b) => s + b.total, 0);
  const occupees = batiments.reduce((s, b) => s + b.occupees, 0);

  res.json({
    date: today,
    totaux: {
      batiments: batiments.length,
      chambres: total,
      occupees,
      lits: batiments.reduce((s, b) => s + b.lits, 0),
      renovation: batiments.reduce((s, b) => s + b.renovation, 0),
      stagiaires_loges: dans(aff),
      signalements_ouverts: dans(sig),
      renovations_en_cours: dans(ren)
    },
    taux_occupation: total ? Math.round((occupees / total) * 100) : 0,
    batiments
  });
}));

export default router;

import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { ETATS_CHAMBRE } from '../config/constants.js';

const router = Router();

const count = (table, filter) => {
  let q = supabaseAdmin.from(table).select('*', { count: 'exact', head: true });
  if (filter) q = q.eq(filter[0], filter[1]);
  return q.then(({ count: c, error }) => {
    if (error) throw error;
    return c ?? 0;
  });
};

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

export default router;
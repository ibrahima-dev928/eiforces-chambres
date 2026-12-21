import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('affectations').select(`
    *,
    stagiaires (id, nom, prenom, matricule, photo_url, nationalite),
    chambres (id, numero, type, batiment_id, batiments (nom))
  `);

  if (req.query.statut) query = query.eq('statut', req.query.statut);
  if (req.query.chambre_id) query = query.eq('chambre_id', req.query.chambre_id);
  if (req.query.stagiaire_id) query = query.eq('stagiaire_id', req.query.stagiaire_id);

  const { data, error } = await query.order('date_debut', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

/**
 * POST /api/affectations
 * Loger un stagiaire dans une chambre (avec gestion capacité + dates + notes)
 */
router.post('/', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { stagiaire_id, chambre_id, lit_id, date_debut, date_fin, notes } = req.body;

  if (!stagiaire_id || !chambre_id) {
    return res.status(400).json({ error: 'stagiaire_id et chambre_id requis' });
  }

  // Vérifier que la chambre existe et n'est pas en rénovation ou hors service
  const { data: chambre } = await supabaseAdmin
    .from('chambres').select('capacite_lits, etat').eq('id', chambre_id).single();

  if (!chambre) return res.status(404).json({ error: 'Chambre introuvable' });
  if (['renovation', 'hors_service'].includes(chambre.etat)) {
    return res.status(400).json({ error: 'Chambre indisponible' });
  }

  // Vérifier que le stagiaire n'a pas déjà une affectation active
  const { data: existing } = await supabaseAdmin
    .from('affectations')
    .select('id')
    .eq('stagiaire_id', stagiaire_id)
    .eq('statut', 'active');

  if (existing && existing.length > 0) {
    return res.status(400).json({ error: 'Ce stagiaire a déjà une affectation active' });
  }

  // Vérifier la capacité
  const { count: nbOccupants } = await supabaseAdmin
    .from('affectations')
    .select('*', { count: 'exact', head: true })
    .eq('chambre_id', chambre_id)
    .eq('statut', 'active');

  if (nbOccupants >= chambre.capacite_lits) {
    return res.status(400).json({ error: 'Chambre pleine' });
  }

  // Créer l'affectation avec dates et notes
  const { data, error } = await supabaseAdmin
    .from('affectations')
    .insert({
      stagiaire_id,
      chambre_id,
      lit_id: lit_id || null,
      date_debut: date_debut || new Date().toISOString().split('T')[0],
      date_fin: date_fin || null,
      statut: 'active',
      notes: notes || null,
    })
    .select()
    .single();

  if (error) throw error;

  // Mettre à jour l'état de la chambre et du lit
  await supabaseAdmin.from('chambres').update({ etat: 'occupee' }).eq('id', chambre_id);
  if (lit_id) {
    await supabaseAdmin.from('lits').update({ occupe: true }).eq('id', lit_id);
  }

  res.status(201).json(data);
}));

/**
 * PATCH /api/affectations/:id/terminer
 * Libérer un stagiaire
 */
router.patch('/:id/terminer', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: aff } = await supabaseAdmin
    .from('affectations').select('*').eq('id', id).single();

  if (!aff) return res.status(404).json({ error: 'Affectation introuvable' });

  const { data, error } = await supabaseAdmin
    .from('affectations')
    .update({ statut: 'terminee', date_fin: new Date().toISOString().split('T')[0] })
    .eq('id', id).select().single();

  if (error) throw error;

  // Libérer le lit
  if (aff.lit_id) {
    await supabaseAdmin.from('lits').update({ occupe: false }).eq('id', aff.lit_id);
  }

  // Vérifier s'il reste des occupants → sinon libérer la chambre
  const { count } = await supabaseAdmin
    .from('affectations')
    .select('*', { count: 'exact', head: true })
    .eq('chambre_id', aff.chambre_id)
    .eq('statut', 'active');

  if (count === 0) {
    await supabaseAdmin.from('chambres').update({ etat: 'disponible' }).eq('id', aff.chambre_id);
  }

  res.json(data);
}));

export default router;
import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('renovations').select(`
    *,
    chambres (id, numero, batiments (nom))
  `);

  if (req.query.statut) query = query.eq('statut', req.query.statut);

  const { data, error } = await query.order('date_debut', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

router.post('/', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { chambre_id, description, date_debut, date_fin, cout, statut, photo_avant } = req.body;

  if (!chambre_id || !description || !date_debut) {
    return res.status(400).json({ error: 'chambre_id, description et date_debut requis' });
  }

  const { data, error } = await supabaseAdmin
    .from('renovations')
    .insert({ chambre_id, description, date_debut, date_fin, cout, statut, photo_avant })
    .select().single();

  if (error) throw error;

  // Si la rénovation est en cours, la chambre passe en état "rénovation"
  if (statut === 'en_cours' || !statut) {
    await supabaseAdmin.from('chambres').update({ etat: 'renovation' }).eq('id', chambre_id);
  }

  res.status(201).json(data);
}));

router.patch('/:id', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('renovations').update(req.body).eq('id', id).select().single();

  if (error) throw error;

  // Si terminée, la chambre redevient disponible
  if (req.body.statut === 'terminee') {
    await supabaseAdmin.from('chambres').update({ etat: 'disponible' }).eq('id', data.chambre_id);
  }

  res.json(data);
}));

export default router;
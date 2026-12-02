import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('stagiaires').select('*');

  if (req.query.statut) query = query.eq('statut', req.query.statut);
  if (req.query.promotion) query = query.eq('promotion', req.query.promotion);
  if (req.query.q) {
    query = query.or(`nom.ilike.%${req.query.q}%,prenom.ilike.%${req.query.q}%,matricule.ilike.%${req.query.q}%`);
  }

  const { data, error } = await query.order('nom');
  if (error) throw error;
  res.json(data);
}));

router.get('/:id', asyncHandler(async (req, res) => {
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
  const { matricule, nom, prenom } = req.body;
  if (!matricule || !nom || !prenom) {
    return res.status(400).json({ error: 'matricule, nom et prenom requis' });
  }

  const { data, error } = await supabaseAdmin
    .from('stagiaires').insert(req.body).select().single();
  if (error) throw error;
  res.status(201).json(data);
}));

router.put('/:id', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('stagiaires').update(req.body).eq('id', req.params.id).select().single();
  if (error) throw error;
  res.json(data);
}));

router.delete('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('stagiaires').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
}));

export default router;
import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('equipements').select('*').order('nom');
  if (error) throw error;
  res.json(data);
}));

router.post('/', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { nom, icone } = req.body;
  if (!nom) return res.status(400).json({ error: 'nom requis' });

  const { data, error } = await supabaseAdmin
    .from('equipements').insert({ nom, icone }).select().single();
  if (error) throw error;
  res.status(201).json(data);
}));

router.delete('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('equipements').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
}));

export default router;
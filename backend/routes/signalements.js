import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();
const CATEGORIES = ['electricite', 'plomberie', 'equipement', 'autre'];
const STATUTS = ['ouvert', 'en_cours', 'resolu', 'rejete'];

// Liste (admin)
router.get('/', authenticate, asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('signalements').select(`
    *,
    chambres (id, numero, batiments (nom)),
    stagiaires (id, nom, prenom)
  `);
  if (req.query.statut) query = query.eq('statut', req.query.statut);

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

// Création : PUBLIQUE (un stagiaire peut signaler sans compte)
router.post('/', asyncHandler(async (req, res) => {
  const { chambre_id, stagiaire_id, auteur_nom, categorie, description, photo_url, priorite } = req.body;

  if (!categorie || !description) {
    return res.status(400).json({ error: 'categorie et description requis' });
  }
  if (!CATEGORIES.includes(categorie)) {
    return res.status(400).json({ error: `categorie invalide (${CATEGORIES.join(', ')})` });
  }

  const { data, error } = await supabaseAdmin
    .from('signalements')
    .insert({ chambre_id, stagiaire_id, auteur_nom, categorie, description, photo_url, priorite })
    .select().single();
  if (error) throw error;
  res.status(201).json(data);
}));

// Changer le statut (admin)
router.patch('/:id', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { statut, priorite } = req.body;
  const updates = {};

  if (statut) {
    if (!STATUTS.includes(statut)) return res.status(400).json({ error: 'statut invalide' });
    updates.statut = statut;
    if (statut === 'resolu') updates.resolved_at = new Date().toISOString();
  }
  if (priorite) updates.priorite = priorite;

  const { data, error } = await supabaseAdmin
    .from('signalements').update(updates).eq('id', req.params.id).select().single();
  if (error) throw error;
  res.json(data);
}));

router.delete('/:id', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('signalements').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ message: 'Signalement supprimé' });
}));

export default router;
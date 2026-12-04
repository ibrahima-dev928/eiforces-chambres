import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();
const STATUTS = ['planifiee', 'en_cours', 'terminee'];
const CHAMPS_MODIFIABLES = ['description', 'date_debut', 'date_fin', 'cout', 'statut', 'photo_avant', 'photo_apres'];

router.get('/', authenticate, asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('renovations').select(`
    *,
    chambres (id, numero, batiment_id, batiments (nom))
  `);

  if (req.query.statut) query = query.eq('statut', req.query.statut);

  const { data, error } = await query.order('date_debut', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

router.post('/', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { chambre_id, description, date_debut, date_fin, cout, statut, photo_avant, photo_apres } = req.body;

  if (!chambre_id || !description || !date_debut) {
    return res.status(400).json({ error: 'chambre_id, description et date_debut requis' });
  }
  if (statut && !STATUTS.includes(statut)) {
    return res.status(400).json({ error: `statut invalide (${STATUTS.join(', ')})` });
  }

  const { data, error } = await supabaseAdmin
    .from('renovations')
    .insert({ chambre_id, description, date_debut, date_fin, cout, statut, photo_avant, photo_apres })
    .select().single();

  if (error) throw error;

  if (statut === 'en_cours' || !statut) {
    await supabaseAdmin.from('chambres').update({ etat: 'renovation' }).eq('id', chambre_id);
  }

  res.status(201).json(data);
}));

router.patch('/:id', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Seuls ces champs peuvent changer (photos avant / après comprises)
  const updates = {};
  for (const k of CHAMPS_MODIFIABLES) {
    if (req.body[k] === undefined) continue;
    updates[k] = req.body[k] === '' ? null : req.body[k];
  }
  if (updates.statut && !STATUTS.includes(updates.statut)) {
    return res.status(400).json({ error: `statut invalide (${STATUTS.join(', ')})` });
  }
  if (!Object.keys(updates).length) return res.status(400).json({ error: 'Rien à modifier' });

  const { data, error } = await supabaseAdmin
    .from('renovations').update(updates).eq('id', id).select().single();

  if (error) throw error;

  if (updates.statut === 'terminee') {
    await supabaseAdmin.from('chambres').update({ etat: 'disponible' }).eq('id', data.chambre_id);
  }

  res.json(data);
}));

export default router;
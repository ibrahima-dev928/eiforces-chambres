import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

/**
 * GET /api/batiments
 * Liste tous les bâtiments + nb chambres + nb lits
 */
router.get('/', asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('batiments')
    .select(`
      *,
      chambres (
        id, numero, etat, capacite_lits
      )
    `)
    .order('nom');

  if (error) throw error;

  // Enrichir avec statistiques
  const enriched = data.map(b => {
    const chambres = b.chambres || [];
    const totalLits = chambres.reduce((sum, c) => sum + (c.capacite_lits || 0), 0);
    const libres = chambres.filter(c => c.etat === 'disponible').length;
    return {
      ...b,
      nb_chambres: chambres.length,
      nb_lits: totalLits,
      nb_chambres_libres: libres,
      chambres: undefined // on n'envoie pas le détail ici
    };
  });

  res.json(enriched);
}));

/**
 * GET /api/batiments/:id
 * Détail complet d'un bâtiment avec ses chambres et secteurs
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: batiment, error } = await supabaseAdmin
    .from('batiments')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !batiment) return res.status(404).json({ error: 'Bâtiment introuvable' });

  const { data: chambres } = await supabaseAdmin
    .from('chambres')
    .select('*')
    .eq('batiment_id', id)
    .order('numero');

  const { data: secteurs } = await supabaseAdmin
    .from('secteurs')
    .select('*')
    .eq('batiment_id', id)
    .order('nom');

  const { data: photos } = await supabaseAdmin
    .from('photos')
    .select('*')
    .eq('entite_type', 'batiment')
    .eq('entite_id', id)
    .order('ordre');

  res.json({ ...batiment, chambres: chambres || [], secteurs: secteurs || [], photos: photos || [] });
}));

/**
 * POST /api/batiments (admin)
 */
router.post('/', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { nom, type, description, gerant_nom, gerant_telephone, adresse, photo_url } = req.body;

  if (!nom || !type) return res.status(400).json({ error: 'nom et type requis' });

  const { data, error } = await supabaseAdmin
    .from('batiments')
    .insert({ nom, type, description, gerant_nom, gerant_telephone, adresse, photo_url })
    .select()
    .single();

  if (error) throw error;
  res.status(201).json(data);
}));

/**
 * PUT /api/batiments/:id (admin)
 */
router.put('/:id', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabaseAdmin
    .from('batiments')
    .update(req.body)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  res.json(data);
}));

/**
 * DELETE /api/batiments/:id (super_admin)
 */
router.delete('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('batiments').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
}));

export default router;
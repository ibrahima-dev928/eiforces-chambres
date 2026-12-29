import { Router } from 'express';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

/**
 * GET /api/chambres
 * ?batiment_id=&etat=&numero=
 */
router.get('/', asyncHandler(async (req, res) => {
  let query = supabaseAdmin.from('chambres').select(`
    *,
    batiments (id, nom, type),
    secteurs (id, nom)
  `);

  if (req.query.batiment_id) query = query.eq('batiment_id', req.query.batiment_id);
  if (req.query.etat) query = query.eq('etat', req.query.etat);
  if (req.query.numero) query = query.ilike('numero', `%${req.query.numero}%`);

  const { data, error } = await query.order('numero');
  if (error) throw error;
  res.json(data);
}));

/**
 * GET /api/chambres/:id
 * Détail complet : chambre + occupants + équipements + photos + signalements
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: chambre, error } = await supabaseAdmin
    .from('chambres')
    .select(`
      *,
      batiments (id, nom, type, gerant_nom, gerant_telephone),
      secteurs (id, nom, salon)
    `)
    .eq('id', id)
    .single();

  if (error || !chambre) return res.status(404).json({ error: 'Chambre introuvable' });

  // Lits
  const { data: lits } = await supabaseAdmin
    .from('lits').select('*').eq('chambre_id', id).order('position');

  // ✅ Occupants actuels — jointure avec stagiaires (nom, prénom, grade, nationalité, etc.)
  const { data: affectations } = await supabaseAdmin
    .from('affectations')
    .select(`
      id, date_debut, statut, lit_id,
      stagiaires (id, nom, prenom, grade, nationalite, matricule, photo_url, telephone, promotion, specialite)
    `)
    .eq('chambre_id', id)
    .eq('statut', 'active');

  // ✅ Aplatir les occupants pour que le frontend ait directement `nom`, `prenom`, etc.
  const occupants = (affectations || []).map((a) => {
    const s = a.stagiaires || {};
    return {
      id: s.id || a.id,
      nom: s.nom || '—',
      prenom: s.prenom || '',
      grade: s.grade || '',
      nationalite: s.nationalite || '—',
      matricule: s.matricule || '—',
      photo_url: s.photo_url || null,
      telephone: s.telephone || '—',
      promotion: s.promotion || '—',
      specialite: s.specialite || '—',
      date_debut: a.date_debut,
      affectation_id: a.id,
      lit_id: a.lit_id,
    };
  });

  // Équipements
  const { data: equipements } = await supabaseAdmin
    .from('chambre_equipements')
    .select(`
      id, quantite, etat,
      equipements (id, nom, icone)
    `)
    .eq('chambre_id', id);

  // Photos
  const { data: photos } = await supabaseAdmin
    .from('photos')
    .select('*')
    .eq('entite_type', 'chambre')
    .eq('entite_id', id)
    .order('ordre');

  // Signalements récents
  const { data: signalements } = await supabaseAdmin
    .from('signalements')
    .select('*')
    .eq('chambre_id', id)
    .neq('statut', 'resolu')
    .order('created_at', { ascending: false });

  res.json({
    ...chambre,
    lits: lits || [],
    occupants,
    equipements: equipements || [],
    photos: photos || [],
    signalements: signalements || []
  });
}));

/**
 * POST /api/chambres (admin)
 */
router.post('/', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const {
    batiment_id, secteur_id, numero, etage, type, capacite_lits,
    est_suite, a_clim, a_frigo, a_tele, notes
  } = req.body;

  if (!batiment_id || !numero || !type) {
    return res.status(400).json({ error: 'batiment_id, numero et type requis' });
  }

  const { data: chambre, error } = await supabaseAdmin
    .from('chambres')
    .insert({
      batiment_id, secteur_id, numero, etage: etage || 0, type,
      capacite_lits: capacite_lits || 1, est_suite: est_suite || false,
      a_clim: a_clim || false, a_frigo: a_frigo || false,
      a_tele: a_tele || false, notes
    })
    .select()
    .single();

  if (error) throw error;

  // Créer automatiquement les lits
  const lits = Array.from({ length: capacite_lits || 1 }, (_, i) => ({
    chambre_id: chambre.id,
    position: i + 1
  }));
  await supabaseAdmin.from('lits').insert(lits);

  res.status(201).json(chambre);
}));

/**
 * PUT /api/chambres/:id (admin)
 */
router.put('/:id', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('chambres')
    .update(req.body)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) throw error;
  res.json(data);
}));

/**
 * PATCH /api/chambres/:id/etat
 */
router.patch('/:id/etat', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { etat } = req.body;
  if (!['disponible', 'occupee', 'renovation', 'hors_service'].includes(etat)) {
    return res.status(400).json({ error: 'État invalide' });
  }

  const { data, error } = await supabaseAdmin
    .from('chambres').update({ etat }).eq('id', req.params.id).select().single();

  if (error) throw error;
  res.json(data);
}));

/**
 * DELETE /api/chambres/:id (super_admin)
 */
router.delete('/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('chambres').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
}));

/**
 * POST /api/chambres/:id/equipements
 * Ajouter/mettre à jour un équipement
 */
router.post('/:id/equipements', authenticate, authorize('admin', 'super_admin', 'gestionnaire'), asyncHandler(async (req, res) => {
  const { equipement_id, quantite = 1, etat = 'present' } = req.body;
  if (!equipement_id) return res.status(400).json({ error: 'equipement_id requis' });

  const { data, error } = await supabaseAdmin
    .from('chambre_equipements')
    .upsert({
      chambre_id: req.params.id,
      equipement_id, quantite, etat
    }, { onConflict: 'chambre_id,equipement_id' })
    .select()
    .single();

  if (error) throw error;
  res.json(data);
}));

export default router;
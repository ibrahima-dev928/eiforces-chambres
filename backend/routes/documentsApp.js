import { Router } from 'express';
import multer from 'multer';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Nettoie le nom de fichier (accents, espaces, caractères spéciaux)
const sanitizeFileName = (name) => {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');
};

// ============================================================
// GET /api/documents-app — Liste des documents
// ============================================================
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('documents_app')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

// ============================================================
// POST /api/documents-app/upload — Uploader un document
// ============================================================
router.post('/upload', authenticate, authorize('admin', 'super_admin'), upload.single('fichier'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Fichier obligatoire' });
  }

  const { titre, description } = req.body;
  if (!titre) {
    return res.status(400).json({ error: 'Titre obligatoire' });
  }

  // 1. Upload du fichier vers Supabase Storage
  const safeName = sanitizeFileName(req.file.originalname);
  const fichierName = `documents-app/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from('eiforces-files')
    .upload(fichierName, req.file.buffer, { contentType: req.file.mimetype });

  if (uploadError) {
    console.error('Upload error:', uploadError);
    throw uploadError;
  }

  // 2. URL publique
  const { data: urlData } = supabaseAdmin.storage
    .from('eiforces-files')
    .getPublicUrl(fichierName);

  // 3. Enregistrer en base
  const { data, error } = await supabaseAdmin
    .from('documents_app')
    .insert({
      titre,
      description: description || null,
      fichier_url: urlData.publicUrl,
      fichier_nom: req.file.originalname,
      fichier_type: req.file.mimetype,
      fichier_taille: req.file.size,
      uploade_par: req.user.id,
    })
    .select()
    .single();

  if (error) throw error;
  res.status(201).json(data);
}));

// ============================================================
// DELETE /api/documents-app/:id — Supprimer un document
// ============================================================
router.delete('/:id', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { data: doc, error: findError } = await supabaseAdmin
    .from('documents_app')
    .select('*')
    .eq('id', req.params.id)
    .single();

  if (findError || !doc) {
    return res.status(404).json({ error: 'Document introuvable' });
  }

  // Supprimer de Supabase Storage
  const path = doc.fichier_url.split('/eiforces-files/')[1];
  if (path) {
    await supabaseAdmin.storage.from('eiforces-files').remove([decodeURIComponent(path)]);
  }

  // Supprimer de la base
  const { error } = await supabaseAdmin
    .from('documents_app')
    .delete()
    .eq('id', req.params.id);

  if (error) throw error;
  res.json({ success: true });
}));

export default router;
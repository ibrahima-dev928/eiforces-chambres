import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { canTouch } from '../middlewares/scope.js';
import { PHOTO_BUCKET } from '../config/constants.js';

const router = Router();
const TYPES_ENTITE = ['batiment', 'chambre', 'stagiaire', 'renovation'];

// ---------- MIMES acceptés : images uniquement ----------
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

// ---------- BUCKET ----------
let bucketReady = false;
async function ensureBucket() {
  if (bucketReady) return;
  const { data } = await supabaseAdmin.storage.getBucket(PHOTO_BUCKET);

  const config = {
    public: true,
    fileSizeLimit: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: IMAGE_MIMES
  };

  if (!data) {
    const { error } = await supabaseAdmin.storage.createBucket(PHOTO_BUCKET, config);
    if (error && !/already exists/i.test(error.message)) throw error;
  } else {
    await supabaseAdmin.storage.updateBucket(PHOTO_BUCKET, config);
  }

  bucketReady = true;
}

// ---------- MULTER ----------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (IMAGE_MIMES.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Format accepté : JPG, PNG ou WEBP uniquement'));
  }
});

// ---------- GET : photos d'une entité (public) ----------
router.get('/', asyncHandler(async (req, res) => {
  const { entite_type, entite_id } = req.query;
  if (!entite_type || !entite_id) {
    return res.status(400).json({ error: 'entite_type et entite_id requis' });
  }
  const { data, error } = await supabaseAdmin
    .from('photos')
    .select('*')
    .eq('entite_type', entite_type)
    .eq('entite_id', entite_id)
    .order('ordre');
  if (error) throw error;
  res.json(data);
}));

// ---------- POST : upload photo (champ "photo") ----------
router.post(
  '/',
  authenticate,
  authorize('admin', 'super_admin', 'gestionnaire'),
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    const { entite_type, entite_id, legende = '' } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier reçu (champ "photo")' });
    }
    if (!TYPES_ENTITE.includes(entite_type) || !entite_id) {
      return res.status(400).json({
        error: `entite_type (${TYPES_ENTITE.join(', ')}) et entite_id requis`
      });
    }
    if (!(await canTouch(req.user, entite_type, entite_id))) {
      return res.status(403).json({ error: 'Accès refusé : autre bâtiment' });
    }

    await ensureBucket();

    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const filePath = `${entite_type}/${entite_id}/${Date.now()}${ext}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from(PHOTO_BUCKET)
      .upload(filePath, req.file.buffer, { contentType: req.file.mimetype });
    if (upErr) throw upErr;

    const { data: pub } = supabaseAdmin.storage
      .from(PHOTO_BUCKET)
      .getPublicUrl(filePath);

    const { data, error } = await supabaseAdmin
      .from('photos')
      .insert({ entite_type, entite_id, url: pub.publicUrl, legende })
      .select()
      .single();
    if (error) throw error;

    res.status(201).json(data);
  })
);

// ---------- DELETE ----------
router.delete('/:id', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { data: photo } = await supabaseAdmin
    .from('photos').select('*').eq('id', req.params.id).single();

  if (!photo) return res.status(404).json({ error: 'Photo introuvable' });

  const storagePath = photo.url.split(`/${PHOTO_BUCKET}/`)[1];
  if (storagePath) {
    await supabaseAdmin.storage.from(PHOTO_BUCKET).remove([storagePath]);
  }

  const { error } = await supabaseAdmin.from('photos').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ message: 'Photo supprimée' });
}));

export default router;
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { canTouch } from '../middlewares/scope.js';
import { PHOTO_BUCKET } from '../config/constants.js';

const router = Router();
const TYPES = ['batiment', 'chambre', 'stagiaire', 'renovation'];

// Crée le bucket "photos" (public) s'il n'existe pas encore
let bucketReady = false;
async function ensureBucket() {
  if (bucketReady) return;
  const { data } = await supabaseAdmin.storage.getBucket(PHOTO_BUCKET);
  if (!data) {
    const { error } = await supabaseAdmin.storage.createBucket(PHOTO_BUCKET, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp']
    });
    if (error && !/already exists/i.test(error.message)) throw error;
  } else if (!data.public) {
    await supabaseAdmin.storage.updateBucket(PHOTO_BUCKET, { public: true });
  }
  bucketReady = true;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Format accepté : JPG, PNG ou WEBP'));
  }
});

// Photos d'une entité (public)
router.get('/', asyncHandler(async (req, res) => {
  const { entite_type, entite_id } = req.query;
  if (!entite_type || !entite_id) {
    return res.status(400).json({ error: 'entite_type et entite_id requis' });
  }
  const { data, error } = await supabaseAdmin
    .from('photos').select('*')
    .eq('entite_type', entite_type).eq('entite_id', entite_id)
    .order('ordre');
  if (error) throw error;
  res.json(data);
}));

// Upload (champ du formulaire : "photo")
router.post('/', authenticate, authorize('admin', 'super_admin', 'gestionnaire'),
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    const { entite_type, entite_id, legende } = req.body;

    if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu (champ "photo")' });
    if (!TYPES.includes(entite_type) || !entite_id) {
      return res.status(400).json({ error: `entite_type (${TYPES.join(', ')}) et entite_id requis` });
    }
    if (!(await canTouch(req.user, entite_type, entite_id))) {
      return res.status(403).json({ error: 'Accès refusé : cette photo concerne un autre bâtiment' });
    }

    await ensureBucket();

    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const filePath = `${entite_type}/${entite_id}/${Date.now()}${ext}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from(PHOTO_BUCKET)
      .upload(filePath, req.file.buffer, { contentType: req.file.mimetype });
    if (upErr) throw upErr;

    const { data: pub } = supabaseAdmin.storage.from(PHOTO_BUCKET).getPublicUrl(filePath);

    const { data, error } = await supabaseAdmin
      .from('photos')
      .insert({ entite_type, entite_id, url: pub.publicUrl, legende })
      .select().single();
    if (error) throw error;

    res.status(201).json(data);
  })
);

router.delete('/:id', authenticate, authorize('admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { data: photo } = await supabaseAdmin.from('photos').select('*').eq('id', req.params.id).single();
  if (!photo) return res.status(404).json({ error: 'Photo introuvable' });

  const storagePath = photo.url.split(`/${PHOTO_BUCKET}/`)[1];
  if (storagePath) await supabaseAdmin.storage.from(PHOTO_BUCKET).remove([storagePath]);

  const { error } = await supabaseAdmin.from('photos').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ message: 'Photo supprimée' });
}));

export default router;

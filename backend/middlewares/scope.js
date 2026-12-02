import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../supabase.js';
import { asyncHandler } from './errorHandler.js';

/**
 * Un gérant (rôle "gestionnaire" lié à un bâtiment) ne peut modifier que les données de SON bâtiment.
 * Les lectures (GET) restent libres ; les comptes admin / super_admin ne sont pas concernés.
 */
const refuse = (res) =>
  res.status(403).json({ error: 'Accès refusé : cette action concerne un autre bâtiment' });

async function batimentDeChambre(chambreId) {
  if (!chambreId) return null;
  const { data } = await supabaseAdmin.from('chambres').select('batiment_id').eq('id', chambreId).maybeSingle();
  return data?.batiment_id ?? null;
}

async function batimentVia(table, id) {
  const { data } = await supabaseAdmin.from(table).select('chambre_id').eq('id', id).maybeSingle();
  return data ? batimentDeChambre(data.chambre_id) : null;
}

export function scopeGerant(kind) {
  return asyncHandler(async (req, res, next) => {
    if (req.method === 'GET' || req.method === 'OPTIONS') return next();

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next();                       // la route renverra 401
    let user;
    try { user = jwt.verify(token, process.env.JWT_SECRET); } catch { return next(); }
    if (user.role !== 'gestionnaire' || !user.batiment_id) return next();

    const mine = user.batiment_id;
    const id = req.path.split('/').filter(Boolean)[0];
    let owner = null;

    switch (kind) {
      case 'chambres':
        if (req.method === 'POST') { req.body.batiment_id = mine; return next(); }
        if (req.body && 'batiment_id' in req.body) req.body.batiment_id = mine;
        owner = await batimentDeChambre(id);
        break;
      case 'affectations':
        owner = req.method === 'POST' ? await batimentDeChambre(req.body?.chambre_id) : await batimentVia('affectations', id);
        break;
      case 'renovations':
        owner = req.method === 'POST' ? await batimentDeChambre(req.body?.chambre_id) : await batimentVia('renovations', id);
        break;
      case 'signalements':
        if (req.method === 'POST') return next();    // la création reste ouverte
        owner = await batimentVia('signalements', id);
        break;
      default:
        return next();
    }

    if (owner === null) return next();               // introuvable : la route répondra 404/400
    if (owner !== mine) return refuse(res);
    next();
  });
}

/** Utilisé par routes/photos.js (le fichier arrive en multipart, donc contrôlé dans la route). */
export async function canTouch(user, type, id) {
  if (user.role !== 'gestionnaire' || !user.batiment_id) return true;
  if (type === 'batiment') return id === user.batiment_id;
  if (type === 'chambre') return (await batimentDeChambre(id)) === user.batiment_id;
  return false;
}

import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../supabase.js';
import { asyncHandler } from './errorHandler.js';

/* ---------- Dates (fuseau du Cameroun) ---------- */
export const aujourdhui = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Douala' });

// Nombre de jours entre deux dates "AAAA-MM-JJ"
export const diffJours = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

/**
 * Bâtiment que le gérant a le droit de modifier AUJOURD'HUI :
 * celui de sa permanence en cours (null si aucune ou si son compte est désactivé).
 */
export async function batimentActif(userId) {
  const today = aujourdhui();
  const { data: perm } = await supabaseAdmin
    .from('permanences')
    .select('batiment_id')
    .eq('utilisateur_id', userId)
    .lte('date_debut', today)
    .gte('date_fin', today)
    .limit(1)
    .maybeSingle();
  if (!perm) return null;

  const { data: user } = await supabaseAdmin.from('utilisateurs').select('actif').eq('id', userId).maybeSingle();
  return user?.actif ? perm.batiment_id : null;
}

/* ---------- Contrôle des modifications ---------- */
async function batimentDeChambre(chambreId) {
  if (!chambreId) return null;
  const { data } = await supabaseAdmin.from('chambres').select('batiment_id').eq('id', chambreId).maybeSingle();
  return data?.batiment_id ?? null;
}

async function batimentVia(table, id) {
  const { data } = await supabaseAdmin.from(table).select('chambre_id').eq('id', id).maybeSingle();
  return data ? batimentDeChambre(data.chambre_id) : null;
}

/**
 * Un gérant (rôle "gestionnaire") ne peut modifier que les données du bâtiment
 * dont il a la permanence EN COURS. Hors permanence : lecture seule.
 * Les comptes admin / super_admin ne sont pas concernés. Les lectures (GET) restent libres.
 */
export function scopeGerant(kind) {
  return asyncHandler(async (req, res, next) => {
    if (req.method === 'GET' || req.method === 'OPTIONS') return next();

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next();                       // la route renverra 401
    let user;
    try { user = jwt.verify(token, process.env.JWT_SECRET); } catch { return next(); }
    if (user.role !== 'gestionnaire') return next();

    if (kind === 'signalements' && req.method === 'POST') return next();   // création ouverte à tous

    const mine = await batimentActif(user.id);
    if (!mine) {
      return res.status(403).json({
        error: "Vous n'avez pas de permanence en cours : modification impossible."
      });
    }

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
        owner = await batimentVia('signalements', id);
        break;
      default:
        return next();
    }

    if (owner === null) return next();               // introuvable : la route répondra 404/400
    if (owner !== mine) {
      return res.status(403).json({ error: 'Accès refusé : cette action concerne un autre bâtiment' });
    }
    next();
  });
}

/** Utilisé par routes/photos.js (le fichier arrive en multipart, donc contrôlé dans la route). */
export async function canTouch(user, type, id) {
  if (user.role !== 'gestionnaire') return true;
  const mine = await batimentActif(user.id);
  if (!mine) return false;
  if (type === 'batiment') return id === mine;
  if (type === 'chambre') return (await batimentDeChambre(id)) === mine;
  if (type === 'renovation') return (await batimentVia('renovations', id)) === mine;
  return false;
}
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../supabase.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();
const ROLES = ['super_admin', 'admin', 'gestionnaire'];   // gestionnaire = gérant d'un bâtiment

const publicUser = (u) => ({
  id: u.id, email: u.email, nom: u.nom, role: u.role, batiment_id: u.batiment_id ?? null
});

function readToken(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try { return jwt.verify(token, process.env.JWT_SECRET); } catch { return null; }
}

/**
 * POST /api/auth/register
 * Le tout premier compte est libre ; ensuite seul un super_admin peut créer un utilisateur.
 */
router.post('/register', asyncHandler(async (req, res) => {
  const { email, password, nom, role = 'admin', batiment_id = null } = req.body;

  if (!email || !password || !nom) {
    return res.status(400).json({ error: 'email, password et nom sont requis' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères' });
  }
  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: `Rôle invalide (${ROLES.join(', ')})` });
  }
  if (role === 'gestionnaire' && !batiment_id) {
    return res.status(400).json({ error: "Choisissez le bâtiment que ce gérant va gérer" });
  }

  const { count } = await supabaseAdmin.from('utilisateurs').select('*', { count: 'exact', head: true });
  if (count > 0) {
    const caller = readToken(req);
    if (!caller) return res.status(401).json({ error: 'Token manquant ou invalide' });
    if (caller.role !== 'super_admin') {
      return res.status(403).json({ error: 'Seul un super_admin peut créer un utilisateur' });
    }
  }

  const hash = await bcrypt.hash(password, 10);
  const { data, error } = await supabaseAdmin
    .from('utilisateurs')
    .insert({
      email: String(email).trim().toLowerCase(), password_hash: hash, nom, role,
      batiment_id: role === 'gestionnaire' ? batiment_id : null
    })
    .select('id, email, nom, role, batiment_id')
    .single();

  if (error) {
    const msg = error.code === '23505' ? 'Cet e-mail est déjà utilisé' : error.message;
    return res.status(400).json({ error: msg });
  }
  res.status(201).json({ user: data });
}));

/**
 * POST /api/auth/login
 */
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email et password requis' });

  const { data: user } = await supabaseAdmin
    .from('utilisateurs')
    .select('*')
    .eq('email', String(email).trim().toLowerCase())
    .eq('actif', true)
    .maybeSingle();

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  }

  const me = publicUser(user);
  const token = jwt.sign(me, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.json({ token, user: me });
}));

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('utilisateurs')
    .select('id, email, nom, role, batiment_id, actif, created_at')
    .eq('id', req.user.id)
    .single();
  if (error) return res.status(404).json({ error: 'Utilisateur introuvable' });
  res.json(data);
}));

/**
 * GET /api/auth/users (super_admin) : liste des comptes avec leur bâtiment
 */
router.get('/users', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('utilisateurs')
    .select('id, email, nom, role, actif, batiment_id, created_at, batiments (nom)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

/**
 * PATCH /api/auth/users/:id (super_admin) : nom, bâtiment, activation, nouveau mot de passe
 */
router.patch('/users/:id', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
  const { nom, actif, batiment_id, password } = req.body;
  const updates = {};

  if (nom !== undefined) updates.nom = nom;
  if (batiment_id !== undefined) updates.batiment_id = batiment_id || null;
  if (actif !== undefined) {
    if (actif === false && req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas désactiver votre propre compte' });
    }
    updates.actif = !!actif;
  }
  if (password !== undefined) {
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères' });
    }
    updates.password_hash = await bcrypt.hash(password, 10);
  }
  if (!Object.keys(updates).length) return res.status(400).json({ error: 'Rien à modifier' });

  const { data, error } = await supabaseAdmin
    .from('utilisateurs').update(updates).eq('id', req.params.id)
    .select('id, email, nom, role, actif, batiment_id').single();
  if (error) throw error;
  res.json(data);
}));

export default router;

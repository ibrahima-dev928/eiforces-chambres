import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY } = process.env;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_KEY) {
  throw new Error('❌ Variables Supabase manquantes dans .env');
}

// Client "public" (respecte les RLS)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Client "admin" (bypass RLS, à utiliser UNIQUEMENT côté serveur)
export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

console.log('✅ Clients Supabase initialisés');
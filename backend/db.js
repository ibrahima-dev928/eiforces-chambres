// Petit wrapper pour faciliter les requêtes Supabase
import { supabaseAdmin } from './supabase.js';

/**
 * Récupère plusieurs lignes avec filtres
 * @param {string} table
 * @param {object} options - { select, filters, order, limit }
 */
export async function findMany(table, options = {}) {
  const {
    select = '*',
    filters = [],
    order = null,
    limit = null
  } = options;

  let query = supabaseAdmin.from(table).select(select);

  filters.forEach(([col, op, val]) => {
    query = query.filter(col, op, val);
  });

  if (order) query = query.order(order.column, { ascending: order.ascending ?? true });
  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function findOne(table, id, select = '*') {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select(select)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function insertOne(table, payload) {
  const { data, error } = await supabaseAdmin
    .from(table)
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateOne(table, id, payload) {
  const { data, error } = await supabaseAdmin
    .from(table)
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteOne(table, id) {
  const { error } = await supabaseAdmin.from(table).delete().eq('id', id);
  if (error) throw error;
  return true;
}
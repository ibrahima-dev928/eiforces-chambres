import { api } from './api.js';

/**
 * Envoie une photo (facultative) puis l'associe à la fiche.
 *  - field  : colonne à renseigner (photo_url par défaut ; photo_avant / photo_apres pour les rénovations)
 *  - method : 'put' (par défaut) ou 'patch'
 * Ne fait rien si aucun fichier n'est choisi.
 */
export async function attachPhoto(entiteType, entiteId, file, putPath, field = 'photo_url', method = 'put') {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('format accepté : JPG, PNG ou WEBP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('fichier trop lourd (5 Mo maximum).');

  const fd = new FormData();
  fd.append('entite_type', entiteType);
  fd.append('entite_id', entiteId);
  fd.append('photo', file);

  const photo = await api.upload('/photos', fd);
  await api[method](putPath, { [field]: photo.url });
}
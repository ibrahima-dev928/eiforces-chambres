import { api } from './api.js';

/**
 * Envoie une photo (facultative) puis l'associe à la fiche via photo_url.
 * Ne fait rien si aucun fichier n'est choisi.
 */
export async function attachPhoto(entiteType, entiteId, file, putPath) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('format accepté : JPG, PNG ou WEBP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('fichier trop lourd (5 Mo maximum).');

  const fd = new FormData();
  fd.append('entite_type', entiteType);
  fd.append('entite_id', entiteId);
  fd.append('photo', file);

  const photo = await api.upload('/photos', fd);
  await api.put(putPath, { photo_url: photo.url });
}

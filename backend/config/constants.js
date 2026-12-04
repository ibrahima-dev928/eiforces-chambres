// ============================================
// backend/config/constants.js
// Constantes du BACKEND (API)
// ============================================

export const ROLES = {
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
  GESTIONNAIRE: 'gestionnaire'
};

export const ETATS_CHAMBRE = {
  DISPONIBLE: 'disponible',
  OCCUPEE: 'occupee',
  RENOVATION: 'renovation',
  HORS_SERVICE: 'hors_service'
};

export const STATUTS_SIGNALEMENT = {
  OUVERT: 'ouvert',
  EN_COURS: 'en_cours',
  RESOLU: 'resolu',
  REJETE: 'rejete'
};

export const STATUTS_RENOVATION = {
  PLANIFIEE: 'planifiee',
  EN_COURS: 'en_cours',
  TERMINEE: 'terminee'
};

export const PHOTO_BUCKET = 'photos';

export const UPLOAD_LIMITS = {
  IMAGE_MB: 5
};

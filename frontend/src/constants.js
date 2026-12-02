// [valeur API, libellé affiché]
export const TYPE_BATIMENT = [['dortoir', 'Dortoir'], ['hotel', 'Hôtel'], ['cadres', 'Dortoir de cadres'], ['expert', 'Experts']];
export const TYPE_CHAMBRE = [['individuelle', 'Individuelle'], ['double', 'Double'], ['suite', 'Suite'], ['superposee', 'Lits superposés']];
export const SEXE = [['M', 'Masculin'], ['F', 'Féminin']];
export const STATUT_STAGIAIRE = [['actif', 'Actif'], ['sorti', 'Sorti'], ['suspendu', 'Suspendu']];
export const CATEGORIE_SIGNALEMENT = [['electricite', 'Électricité'], ['plomberie', 'Plomberie'], ['equipement', 'Équipement'], ['autre', 'Autre']];
export const PRIORITE = [['basse', 'Basse'], ['normale', 'Normale'], ['haute', 'Haute']];
export const STATUT_SIGNALEMENT = [['ouvert', 'Ouvert'], ['en_cours', 'En cours'], ['resolu', 'Résolu'], ['rejete', 'Rejeté']];
export const STATUT_RENOVATION = [['planifiee', 'Planifiée'], ['en_cours', 'En cours'], ['terminee', 'Terminée']];
export const ETATS_CHAMBRE = [['disponible', 'Disponible'], ['occupee', 'Occupée'], ['renovation', 'En rénovation'], ['hors_service', 'Hors service']];

// Couleur du badge selon la valeur
export const TONE = {
  disponible: 'ok', occupee: 'info', renovation: 'warn', hors_service: 'bad',
  actif: 'ok', sorti: 'neutral', suspendu: 'warn',
  active: 'ok', terminee: 'neutral',
  ouvert: 'bad', en_cours: 'warn', resolu: 'ok', rejete: 'neutral', planifiee: 'info',
  basse: 'neutral', normale: 'info', haute: 'bad', info: 'info'
};

export const ROLE_LABEL = { super_admin: 'Super administrateur', admin: 'Administrateur', gestionnaire: 'Gérant de bâtiment' };

export const label = (list, value) => list.find(([v]) => v === value)?.[1] ?? value ?? '—';

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

// Chaînes vides → null (les colonnes CHECK de PostgreSQL refusent '')
export const clean = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === '' ? null : v]));

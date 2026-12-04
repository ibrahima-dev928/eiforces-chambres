// ============================================
// frontend/src/constants.js
// Constantes du FRONTEND (UI / affichage)
// ============================================

export const TYPE_BATIMENT = [
  ['dortoir', 'Dortoir'],
  ['hotel', 'Hôtel'],
  ['cadres', 'Dortoir de cadres'],
  ['expert', 'Experts']
];

export const TYPE_CHAMBRE = [
  ['individuelle', 'Individuelle'],
  ['double', 'Double'],
  ['suite', 'Suite'],
  ['superposee', 'Lits superposés']
];

export const SEXE = [
  ['M', 'Masculin'],
  ['F', 'Féminin']
];

export const STATUT_STAGIAIRE = [
  ['actif', 'Actif'],
  ['sorti', 'Sorti'],
  ['suspendu', 'Suspendu']
];

export const CATEGORIE_SIGNALEMENT = [
  ['electricite', 'Électricité'],
  ['plomberie', 'Plomberie'],
  ['equipement', 'Équipement'],
  ['autre', 'Autre']
];

export const PRIORITE = [
  ['basse', 'Basse'],
  ['normale', 'Normale'],
  ['haute', 'Haute']
];

export const STATUT_SIGNALEMENT = [
  ['ouvert', 'Ouvert'],
  ['en_cours', 'En cours'],
  ['resolu', 'Résolu'],
  ['rejete', 'Rejeté']
];

export const STATUT_RENOVATION = [
  ['planifiee', 'Planifiée'],
  ['en_cours', 'En cours'],
  ['terminee', 'Terminée']
];

export const ETATS_CHAMBRE = [
  ['disponible', 'Disponible'],
  ['occupee', 'Occupée'],
  ['renovation', 'En rénovation'],
  ['hors_service', 'Hors service']
];

export const TONE = {
  disponible: 'ok', occupee: 'info', renovation: 'warn', hors_service: 'bad',
  actif: 'ok', sorti: 'neutral', suspendu: 'warn',
  active: 'ok', terminee: 'neutral',
  ouvert: 'bad', en_cours: 'warn', resolu: 'ok', rejete: 'neutral', planifiee: 'info',
  basse: 'neutral', normale: 'info', haute: 'bad', info: 'info'
};

export const ROLE_LABEL = {
  super_admin: 'Super administrateur',
  admin: 'Administrateur',
  gestionnaire: 'Gérant de bâtiment'
};

export const label = (list, value) =>
  list.find(([v]) => v === value)?.[1] ?? value ?? '—';

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('fr-FR') : '—';

export const clean = (o) =>
  Object.fromEntries(
    Object.entries(o).map(([k, v]) => [k, v === '' ? null : v])
  );

export const NATIONALITES = [
  'Camerounaise', 'Tchadienne', 'Centrafricaine',
  'Congolaise (Brazzaville)', 'Congolaise (RDC)', 'Gabonaise',
  'Équato-guinéenne', 'Nigériane', 'Béninoise', 'Togolaise',
  'Ivoirienne', 'Sénégalaise', 'Malienne', 'Burkinabè',
  'Nigérienne', 'Guinéenne', 'Mauritanienne', 'Marocaine',
  'Algérienne', 'Tunisienne', 'Égyptienne', 'Ghanéenne',
  'Libérienne', 'Sierra-léonaise', 'Gambienne', 'Angolaise',
  'Rwandaise', 'Burundaise', 'Kényane', 'Éthiopienne',
  'Tanzanienne', 'Sud-africaine', 'Malgache', 'Comorienne',
  'Djiboutienne', 'São-toméenne', 'Cap-verdienne', 'Française',
  'Belge', 'Canadienne', 'Américaine', 'Chinoise'
];

export const PAYS_CODES = [
  ['CM', 'Cameroun'], ['TD', 'Tchad'], ['CF', 'Centrafrique'],
  ['CG', 'Congo-Brazzaville'], ['CD', 'Congo (RDC)'], ['GA', 'Gabon'],
  ['GQ', 'Guinée équatoriale'], ['NG', 'Nigéria'], ['BJ', 'Bénin'],
  ['TG', 'Togo'], ['CI', "Côte d'Ivoire"], ['SN', 'Sénégal'],
  ['ML', 'Mali'], ['BF', 'Burkina Faso'], ['NE', 'Niger'],
  ['GN', 'Guinée'], ['MR', 'Mauritanie'], ['MA', 'Maroc'],
  ['DZ', 'Algérie'], ['TN', 'Tunisie'], ['EG', 'Égypte'],
  ['GH', 'Ghana'], ['LR', 'Libéria'], ['SL', 'Sierra Leone'],
  ['GM', 'Gambie'], ['AO', 'Angola'], ['RW', 'Rwanda'],
  ['BI', 'Burundi'], ['KE', 'Kenya'], ['ET', 'Éthiopie'],
  ['TZ', 'Tanzanie'], ['ZA', 'Afrique du Sud'], ['MG', 'Madagascar'],
  ['KM', 'Comores'], ['DJ', 'Djibouti'], ['ST', 'São Tomé-et-Príncipe'],
  ['CV', 'Cap-Vert'], ['FR', 'France'], ['BE', 'Belgique'],
  ['CA', 'Canada'], ['US', 'États-Unis'], ['CN', 'Chine']
];

export const drapeau = (code) => {
  if (!code || code.length !== 2) return '🌍';
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    ...[...upper].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)
  );
};

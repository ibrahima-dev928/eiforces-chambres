import { SEXE, STATUT_STAGIAIRE, TYPE_CHAMBRE, fmtDate, label } from '../constants.js';

const lits = (n) => `${n} lit${n > 1 ? 's' : ''}`;

const getDrapeauUrl = (pays) => {
  if (!pays) return null;
  const p = pays.toLowerCase().trim();

  const map = {
    'cameroun': 'cm', 'cameroon': 'cm',
    'tchad': 'td', 'chad': 'td',
    'centrafrique': 'cf', 'centrafricaine': 'cf',
    'congo': 'cg', 'congolaise': 'cg',
    'rdc': 'cd', 'congolais': 'cd',
    'gabon': 'ga', 'gabonaise': 'ga',
    'mali': 'ml', 'malienne': 'ml',
    'senegal': 'sn', 'sénégalaise': 'sn',
    'nigeria': 'ng', 'nigérian': 'ng',
    'niger': 'ne', 'nigérien': 'ne',
    'burkina': 'bf', 'burkinabe': 'bf',
    "cote d'ivoire": 'ci', 'ivoirienne': 'ci',
    'ghana': 'gh', 'benin': 'bj',
    'togo': 'tg', 'guinee': 'gn',
    'madagascar': 'mg', 'malgache': 'mg',
    'ethiopie': 'et', 'kenya': 'ke',
    'tanzanie': 'tz', 'ouganda': 'ug',
    'rwanda': 'rw', 'burundi': 'bi',
    'soudan': 'sd', 'erythree': 'er',
    'djibouti': 'dj', 'angola': 'ao',
    'zambie': 'zm', 'zimbabwe': 'zw',
    'mozambique': 'mz', 'namibie': 'na',
    'maroc': 'ma', 'algerie': 'dz',
    'tunisie': 'tn', 'libye': 'ly',
    'egypte': 'eg',
    'france': 'fr', 'francais': 'fr',
    'belgique': 'be', 'suisse': 'ch',
    'allemagne': 'de', 'espagne': 'es',
    'italie': 'it', 'portugal': 'pt',
    'russie': 'ru', 'royaume-uni': 'gb',
    'etats-unis': 'us', 'usa': 'us',
    'canada': 'ca', 'bresil': 'br',
    'chine': 'cn', 'japon': 'jp',
    'inde': 'in', 'arabie saoudite': 'sa',
    'emirats': 'ae', 'turquie': 'tr',
    'iran': 'ir', 'irak': 'iq',
    'liban': 'lb', 'jordanie': 'jo',
  };

  for (const [key, code] of Object.entries(map)) {
    if (p.includes(key)) return `https://flagcdn.com/w80/${code}.png`;
  }
  return null;
};

const th = { padding: '6px 8px', border: '1px solid #ccc', textAlign: 'left', fontWeight: 'bold' };
const td = { padding: '6px 8px', border: '1px solid #ccc', verticalAlign: 'top' };

function Ligne({ label: lbl, value, flag }) {
  return (
    <tr>
      <td style={{ padding: '4px 8px 4px 0', width: '40%', color: '#555', verticalAlign: 'top' }}>{lbl}</td>
      <td style={{ padding: '4px 0', fontWeight: 600 }}>
        {flag ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {flag && <img src={flag} alt="" style={{ width: '20px', height: '14px', objectFit: 'cover', border: '1px solid #ccc' }} crossOrigin="anonymous" />}
            {value ?? '—'}
          </span>
        ) : (value ?? '—')}
      </td>
    </tr>
  );
}

export default function FicheStagiairePDF({ stagiaire: s, logement: log }) {
  const flagUrl = getDrapeauUrl(s.nationalite);

  return (
    <div
      id="fiche-pdf"
      style={{
        width: '210mm',
        background: '#fff',
        color: '#000',
        fontFamily: 'Arial, sans-serif',
        padding: '15mm',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ borderBottom: '2px solid #1a3a5c', paddingBottom: '8mm', marginBottom: '8mm' }}>
        <h1 style={{ margin: 0, fontSize: '20px', color: '#1a3a5c' }}>FICHE DE STAGIAIRE</h1>
        <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#555' }}>EIFORCES — Gestion des chambres</p>
      </div>

      <div style={{ marginBottom: '8mm' }}>
        <h2 style={{ fontSize: '16px', margin: '0 0 8px', color: '#1a3a5c' }}>
          {s.grade ? `${s.grade} ` : ''}{s.prenom} {s.nom}
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <Ligne label="Matricule" value={s.matricule} />
            <Ligne label="Grade" value={s.grade} />
            <Ligne label="Nationalité" value={s.nationalite} flag={flagUrl} />
            <Ligne label="Sexe" value={s.sexe ? label(SEXE, s.sexe) : ''} />
            <Ligne label="Date de naissance" value={s.date_naissance ? fmtDate(s.date_naissance) : ''} />
            <Ligne label="Téléphone" value={s.telephone} />
            <Ligne label="E-mail" value={s.email} />
            <Ligne label="Promotion" value={s.promotion} />
            <Ligne label="Spécialité" value={s.specialite} />
            <Ligne label="Statut" value={label(STATUT_STAGIAIRE, s.statut)} />
          </tbody>
        </table>
      </div>

      <div>
        <h2 style={{ fontSize: '16px', margin: '0 0 8px', color: '#1a3a5c' }}>Logement actuel</h2>
        {!log ? (
          <p style={{ fontStyle: 'italic', color: '#777' }}>Aucun logement actuel.</p>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '6mm' }}>
              <tbody>
                <Ligne label="Bâtiment" value={log.batiment?.nom} />
                <Ligne label="Chambre" value={log.chambre?.numero} />
                <Ligne label="Étage" value={log.chambre?.etage} />
                <Ligne label="Type" value={label(TYPE_CHAMBRE, log.chambre?.type)} />
                <Ligne label="Capacité" value={lits(log.chambre?.capacite_lits ?? log.occupants.length)} />
                <Ligne label="Depuis le" value={fmtDate(log.date_debut)} />
              </tbody>
            </table>

            <h3 style={{ fontSize: '13px', margin: '0 0 6px', color: '#1a3a5c' }}>
              Occupants de la chambre ({log.occupants.length})
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
              <thead>
                <tr style={{ background: '#eef2f7' }}>
                  <th style={th}>Grade</th>
                  <th style={th}>Nom & Prénom</th>
                  <th style={th}>Matricule</th>
                  <th style={th}>Nationalité</th>
                  <th style={th}>Depuis le</th>
                </tr>
              </thead>
              <tbody>
                {log.occupants.map((o) => (
                  <tr key={o.id}>
                    <td style={td}>{o.grade || '—'}</td>
                    <td style={td}>{o.prenom} {o.nom}{o.est_lui ? ' (lui)' : ''}</td>
                    <td style={td}>{o.matricule || '—'}</td>
                    <td style={td}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        {getDrapeauUrl(o.nationalite) && (
                          <img
                            src={getDrapeauUrl(o.nationalite)}
                            alt=""
                            style={{ width: '16px', height: '11px', objectFit: 'cover', border: '1px solid #ccc' }}
                            crossOrigin="anonymous"
                          />
                        )}
                        {o.nationalite || '—'}
                      </span>
                    </td>
                    <td style={td}>{fmtDate(o.date_debut)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}
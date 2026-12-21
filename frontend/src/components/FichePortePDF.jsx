const LOGO_URL = '/logo.png';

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

export default function FichePortePDF({ stagiaire: s, logement: log }) {
  const dateDebut = log?.date_debut ? new Date(log.date_debut).toLocaleDateString('fr-FR') : '—';
  const dateFin = s.date_depart
    ? new Date(s.date_depart).toLocaleDateString('fr-FR')
    : log?.date_fin
      ? new Date(log.date_fin).toLocaleDateString('fr-FR')
      : '—';
  const periode = dateFin !== '—' ? `${dateDebut} AU ${dateFin}` : `DEPUIS LE ${dateDebut}`;

  const flagUrl = getDrapeauUrl(s.nationalite);

  return (
    // ✅ Format A4 PAYSAGE : 297mm x 210mm
    <div id="fiche-porte-pdf" style={{ width: '297mm', height: '210mm', background: '#fff', color: '#000', fontFamily: 'Arial, sans-serif', padding: '12mm 18mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>

      {/* En-tête bilingue */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px', textAlign: 'center', marginBottom: '4mm' }}>
        <div style={{ width: '35%' }}>
          <div style={{ fontWeight: 'bold' }}>RÉPUBLIQUE DU CAMEROUN</div>
          <div style={{ fontSize: '7px' }}>Paix - Travail - Patrie</div>
          <div style={{ marginTop: '4px', fontWeight: 'bold' }}>ÉCOLE INTERNATIONALE DES FORCES DE SÉCURITÉ</div>
        </div>
        <div style={{ width: '30%', display: 'flex', justifyContent: 'center' }}>
          <img src={LOGO_URL} alt="Logo" style={{ height: '45px', objectFit: 'contain' }} crossOrigin="anonymous" />
        </div>
        <div style={{ width: '35%' }}>
          <div style={{ fontWeight: 'bold' }}>REPUBLIC OF CAMEROON</div>
          <div style={{ fontSize: '7px' }}>Peace - Work - Fatherland</div>
          <div style={{ marginTop: '4px', fontWeight: 'bold' }}>INTERNATIONAL SCHOOL FOR SECURITY FORCES</div>
        </div>
      </div>

      <div style={{ borderTop: '2px solid #000', marginBottom: '6mm' }}></div>

      {/* Titres */}
      <div style={{ textAlign: 'center', marginBottom: '6mm' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 3px 0', letterSpacing: '1px' }}>FICHE D'IDENTIFICATION DE CHAMBRE</h1>
        <h2 style={{ fontSize: '14px', fontWeight: 'bold', margin: 0, letterSpacing: '2px' }}>STAGE {s.promotion || '—'}</h2>
      </div>

      {/* Encadré Numéro de Chambre */}
      <div style={{ backgroundColor: '#1e293b', color: '#fff', padding: '5mm', textAlign: 'center', marginBottom: '6mm', width: '55%', margin: '0 auto 6mm auto', border: '2px solid #000' }}>
        <div style={{ fontSize: '11px', letterSpacing: '4px', marginBottom: '2mm' }}>CHAMBRE N°</div>
        <div style={{ fontSize: '58px', fontWeight: 'bold', lineHeight: 1 }}>{log?.chambre?.numero || '—'}</div>
      </div>

      {/* Nom du stagiaire */}
      <div style={{ textAlign: 'center', fontSize: '22px', fontWeight: 'bold', marginBottom: '6mm' }}>
        {s.nom.toUpperCase()} {s.prenom}
      </div>

      <div style={{ borderTop: '1px solid #000', marginBottom: '6mm' }}></div>

      {/* Grille d'informations */}
      <div style={{ border: '2px solid #000', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', borderBottom: '2px solid #000' }}>
          <div style={{ flex: 1, padding: '3mm', borderRight: '2px solid #000' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>GRADE</div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '1.5mm' }}>{s.grade || '—'}</div>
          </div>
          <div style={{ flex: 1, padding: '3mm', borderRight: '2px solid #000' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>PAYS</div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '1.5mm', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {flagUrl && (
                <img
                  src={flagUrl}
                  alt={s.nationalite}
                  style={{ width: '24px', height: '16px', objectFit: 'cover', border: '1px solid #000' }}
                  crossOrigin="anonymous"
                />
              )}
              {s.nationalite || '—'}
            </div>
          </div>
          <div style={{ flex: 1, padding: '3mm', borderRight: '2px solid #000' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>STAGE</div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '1.5mm' }}>{s.promotion || '—'}</div>
          </div>
          <div style={{ flex: 1, padding: '3mm' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>N° DE TÉLÉPHONE</div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '1.5mm' }}>{s.telephone || '—'}</div>
          </div>
        </div>

        <div style={{ display: 'flex' }}>
          <div style={{ flex: 1, padding: '3mm', borderRight: '2px solid #000' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>HÔTEL</div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '1.5mm' }}>{log?.batiment?.nom || '—'}</div>
          </div>
          <div style={{ flex: 2, padding: '3mm' }}>
            <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>PÉRIODE DU SÉJOUR</div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '1.5mm' }}>{periode}</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 'auto', textAlign: 'center', fontSize: '8px', color: '#555' }}>
        EIFORCES - École Internationale des Forces de Sécurité
      </div>
    </div>
  );
}
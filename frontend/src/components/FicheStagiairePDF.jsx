import { SEXE, STATUT_STAGIAIRE, TYPE_CHAMBRE, fmtDate, label } from '../constants.js';

// Utilisation de votre logo local situé dans le dossier public
const LOGO_URL = "/logo.png";

const fmtDateMaj = (d) => {
  if (!d) return '—';
  return fmtDate(d).toUpperCase();
};

const lits = (n) => `${n} lit${n > 1 ? 's' : ''}`;

// Base de données de drapeaux simples pour les pays fréquents
const getDrapeau = (pays) => {
  if (!pays) return 'linear-gradient(to right, #ccc 33%, #eee 33%, #eee 66%, #ccc 66%)'; // Gris par défaut
  const p = pays.toLowerCase();
  
  if (p.includes('cameroun') || p.includes('cameroon')) return 'linear-gradient(to right, #007A5E 33%, #CE1126 33%, #CE1126 66%, #FCD116 66%)';
  if (p.includes('tchad') || p.includes('chad')) return 'linear-gradient(to right, #002664 33%, #FECB00 33%, #FECB00 66%, #C60C30 66%)';
  if (p.includes('congo') && !p.includes('rdc')) return 'linear-gradient(to right, #009543 33%, #FBDE4A 33%, #FBDE4A 66%, #DC241F 66%)';
  if (p.includes('france')) return 'linear-gradient(to right, #002395 33%, #FFF 33%, #FFF 66%, #ED2939 66%)';
  if (p.includes('gabon')) return 'linear-gradient(to right, #009E60 33%, #FCD116 33%, #FCD116 66%, #0055A4 66%)';
  
  // Par défaut, on génère un dégradé basé sur le texte pour éviter d'avoir un drapeau faux
  return '#e2e8f0'; 
};

const th = { padding: '6px 8px', border: '1px solid #ccc', textAlign: 'left', fontWeight: 'bold' };
const td = { padding: '6px 8px', border: '1px solid #ccc', verticalAlign: 'top' };

function Ligne({ label: lbl, value }) {
  return (
    <tr>
      <td style={{ padding: '4px 8px 4px 0', width: '40%', color: '#555', verticalAlign: 'top' }}>{lbl}</td>
      <td style={{ padding: '4px 0', fontWeight: 600 }}>{value ?? '—'}</td>
    </tr>
  );
}

export default function FicheStagiairePDF({ stagiaire: s, logement: log }) {
  return (
    <div id="fiche-pdf" style={{ width: '210mm', background: '#fff', color: '#000', fontFamily: 'Arial, sans-serif' }}>
      
      {/* ======================================================== */}
      {/* PAGE 1 : LA FICHE DÉTAILLÉE                              */}
      {/* ======================================================== */}
      <div style={{ padding: '15mm', minHeight: '297mm', boxSizing: 'border-box', pageBreakAfter: 'always' }}>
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
              <Ligne label="Nationalité" value={s.nationalite} />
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

        <div style={{ marginBottom: '8mm' }}>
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

              <h3 style={{ fontSize: '13px', margin: '0 0 6px', color: '#1a3a5c' }}>Occupants de la chambre ({log.occupants.length})</h3>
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
                      <td style={td}>{o.nationalite || '—'}</td>
                      <td style={td}>{fmtDate(o.date_debut)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* PAGE 2 : FICHE PORTE (reproduction de la photo)          */}
      {/* ======================================================== */}
      <div style={{ padding: '15mm 20mm', minHeight: '297mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
        
        {/* En-tête bilingue avec logo */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px', textAlign: 'center', marginBottom: '5mm' }}>
          <div style={{ width: '35%' }}>
            <div style={{ fontWeight: 'bold' }}>RÉPUBLIQUE DU CAMEROUN</div>
            <div style={{ fontSize: '7px' }}>Paix - Travail - Patrie</div>
            <div style={{ marginTop: '4px', fontWeight: 'bold' }}>ÉCOLE INTERNATIONALE DES FORCES DE SÉCURITÉ</div>
          </div>
          <div style={{ width: '30%', display: 'flex', justifyContent: 'center' }}>
            {/* Utilisation du logo local */}
            <img src={LOGO_URL} alt="Logo" style={{ height: '50px', objectFit: 'contain' }} crossOrigin="anonymous" />
          </div>
          <div style={{ width: '35%' }}>
            <div style={{ fontWeight: 'bold' }}>REPUBLIC OF CAMEROON</div>
            <div style={{ fontSize: '7px' }}>Peace - Work - Fatherland</div>
            <div style={{ marginTop: '4px', fontWeight: 'bold' }}>INTERNATIONAL SCHOOL FOR SECURITY FORCES</div>
          </div>
        </div>

        {/* Ligne de séparation */}
        <div style={{ borderTop: '2px solid #000', marginBottom: '10mm' }}></div>

        {/* Titres */}
        <div style={{ textAlign: 'center', marginBottom: '10mm' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 4px 0', letterSpacing: '1px' }}>FICHE D'IDENTIFICATION DE CHAMBRE</h1>
          <h2 style={{ fontSize: '14px', fontWeight: 'bold', margin: 0, letterSpacing: '2px' }}>STAGE {s.promotion || '—'}</h2>
        </div>

        {/* Encadré Numéro de Chambre */}
        <div style={{ backgroundColor: '#1e293b', color: '#fff', padding: '8mm', textAlign: 'center', marginBottom: '10mm', width: '70%', margin: '0 auto 10mm auto', border: '2px solid #000' }}>
          <div style={{ fontSize: '12px', letterSpacing: '4px', marginBottom: '3mm' }}>CHAMBRE N°</div>
          <div style={{ fontSize: '65px', fontWeight: 'bold', lineHeight: 1 }}>{log?.chambre?.numero || '—'}</div>
        </div>

        {/* Nom du stagiaire */}
        <div style={{ textAlign: 'center', fontSize: '24px', fontWeight: 'bold', marginBottom: '10mm' }}>
          {s.nom.toUpperCase()} {s.prenom}
        </div>

        {/* Ligne de séparation */}
        <div style={{ borderTop: '1px solid #000', marginBottom: '10mm' }}></div>

        {/* Grille d'informations */}
        <div style={{ border: '2px solid #000', display: 'flex', flexDirection: 'column' }}>
          {/* Ligne 1 */}
          <div style={{ display: 'flex', borderBottom: '2px solid #000' }}>
            <div style={{ flex: 1, padding: '4mm', borderRight: '2px solid #000' }}>
              <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>GRADE</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginTop: '2mm' }}>{s.grade || '—'}</div>
            </div>
            <div style={{ flex: 1, padding: '4mm', borderRight: '2px solid #000' }}>
              <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>PAYS</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginTop: '2mm', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {/* Drapeau dynamique selon le pays */}
                <div style={{ width: '16px', height: '12px', background: getDrapeau(s.nationalite), border: '1px solid #000' }}></div>
                {s.nationalite || '—'}
              </div>
            </div>
            <div style={{ flex: 1, padding: '4mm', borderRight: '2px solid #000' }}>
              <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>STAGE</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginTop: '2mm' }}>{s.promotion || '—'}</div>
            </div>
            <div style={{ flex: 1, padding: '4mm' }}>
              <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>N° DE TÉLÉPHONE</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginTop: '2mm' }}>{s.telephone || '—'}</div>
            </div>
          </div>

          {/* Ligne 2 */}
          <div style={{ display: 'flex' }}>
            <div style={{ flex: 1, padding: '4mm', borderRight: '2px solid #000' }}>
              <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>HÔTEL</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginTop: '2mm' }}>{log?.batiment?.nom || '—'}</div>
            </div>
            <div style={{ flex: 2, padding: '4mm' }}>
              <div style={{ fontSize: '9px', color: '#555', fontWeight: 'bold' }}>PÉRIODE DU SÉJOUR</div>
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginTop: '2mm' }}>
                {fmtDateMaj(log?.date_debut)} AU {fmtDateMaj(log?.date_fin)}
              </div>
            </div>
          </div>
        </div>

        {/* Pied de page */}
        <div style={{ marginTop: 'auto', textAlign: 'center', fontSize: '8px', color: '#555' }}>
          EIFORCES - École Internationale des Forces de Sécurité
        </div>

      </div>
    </div>
  );
}
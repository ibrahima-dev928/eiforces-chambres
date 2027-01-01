import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const LOGO_URL = "/logo.png";
const fmtTel = (t) => t || '—';

export default function EtatNominatif() {
  const [stagiaires, setStagiaires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/stagiaires')
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        list.sort((a, b) => {
          const ca = String(a.logement_actuel?.chambre_numero || 'ZZ');
          const cb = String(b.logement_actuel?.chambre_numero || 'ZZ');
          return ca.localeCompare(cb) || (a.nom || '').localeCompare(b.nom || '');
        });
        setStagiaires(list);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const total = stagiaires.length;
  const parHotel = {};
  stagiaires.forEach((s) => {
    const h = s.logement_actuel?.batiment_nom || 'Non logé';
    parHotel[h] = (parHotel[h] || 0) + 1;
  });

  const handlePrint = () => window.print();

  if (loading) return <div className="state">Chargement…</div>;
  if (error) return <div className="state state-error">{error}</div>;

  return (
    <div>
      <div className="no-print" style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={handlePrint}
          style={{
            padding: '0.6rem 1.2rem',
            background: '#1f3a4d',
            color: 'white',
            border: 'none',
            borderRadius: '0.4rem',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          🖨️ Imprimer / Enregistrer en PDF
        </button>
        <Link
          to="/documents"
          style={{
            padding: '0.6rem 1.2rem',
            background: '#64748b',
            color: 'white',
            borderRadius: '0.4rem',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          📁 Documents
        </Link>
      </div>

      <div id="etat-nominatif-print" className="print-area" style={{
        background: 'white',
        color: 'black',
        fontFamily: 'Arial, sans-serif',
        padding: '15mm 12mm',
        maxWidth: '1200px',
        margin: '0 auto',
      }}>

        {/* En-tête bilingue */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4mm', fontSize: '11px' }}>
          <div style={{ textAlign: 'center', lineHeight: 1.3 }}>
            <div style={{ fontWeight: 'bold' }}>RÉPUBLIQUE DU CAMEROUN</div>
            <div style={{ fontSize: '9px' }}>Paix – Travail – Patrie</div>
            <div style={{ fontWeight: 'bold', marginTop: '3px' }}>ÉCOLE INTERNATIONALE DES FORCES DE SÉCURITÉ</div>
          </div>

          <div style={{ textAlign: 'center', width: '120px' }}>
            <img src={LOGO_URL} alt="Logo EIFORCES" style={{ height: '60px', objectFit: 'contain' }} crossOrigin="anonymous" />
          </div>

          <div style={{ textAlign: 'center', lineHeight: 1.3 }}>
            <div style={{ fontWeight: 'bold' }}>REPUBLIC OF CAMEROON</div>
            <div style={{ fontSize: '9px' }}>Peace – Work – Fatherland</div>
            <div style={{ fontWeight: 'bold', marginTop: '3px' }}>INTERNATIONAL SCHOOL FOR SECURITY FORCES</div>
          </div>
        </div>

        {/* Titre */}
        <div style={{ textAlign: 'center', marginBottom: '4mm' }}>
          <div style={{ fontWeight: 'bold', fontSize: '15px', letterSpacing: '0.5px' }}>
            ÉTAT NOMINATIF DES STAGIAIRES – STAGE BESS 13
          </div>
          <div style={{ fontSize: '11px', marginTop: '2px' }}>
            Répartition par chambre et par hôtel · Période du séjour : 21 juin 2026 au 22 juillet 2027
          </div>
        </div>

        {/* Tableau */}
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ background: '#1f3a4d', color: 'white' }}>
              {['N°', 'NOMS ET PRÉNOMS', 'GRADE', 'PAYS', 'CORPS', 'TÉLÉPHONE', 'CHAMBRE', 'HÔTEL', 'E-MAIL'].map((h) => (
                <th key={h} style={{ padding: '6px 8px', border: '1px solid #1f3a4d', textAlign: 'left', fontWeight: 'bold' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stagiaires.map((s, i) => (
              <tr key={s.id}>
                <td style={td}>{String(i + 1).padStart(2, '0')}</td>
                <td style={td}>{`${s.nom || ''} ${s.prenom || ''}`.trim().toUpperCase()}</td>
                <td style={td}>{s.grade || '—'}</td>
                <td style={td}>{s.nationalite || '—'}</td>
                <td style={td}>{s.specialite || '—'}</td>
                <td style={td}>{fmtTel(s.telephone)}</td>
                <td style={{ ...td, fontWeight: 'bold' }}>{s.logement_actuel?.chambre_numero || '—'}</td>
                <td style={td}>{s.logement_actuel?.batiment_nom || '—'}</td>
                <td style={{ ...td, fontSize: '10px' }}>{s.email || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pied de page */}
        <div style={{
          marginTop: '4mm',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '10px',
          color: '#333',
        }}>
          <span>
            Effectif total : <strong>{total} stagiaires</strong>
            {Object.entries(parHotel).map(([h, n]) => (
              <span key={h}> · {h} : <strong>{n}</strong></span>
            ))}
          </span>
          <span>EIFORCES · École Internationale des Forces de Sécurité</span>
        </div>
      </div>
    </div>
  );
}

const td = {
  padding: '5px 8px',
  border: '1px solid #cbd5e1',
  verticalAlign: 'top',
};
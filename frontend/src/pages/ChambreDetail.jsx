import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad, Loading, ErrorBox, Badge, Empty, PageHeader } from '../components/ui.jsx';
import { ETATS_CHAMBRE, TYPE_CHAMBRE, label, fmtDate } from '../constants.js';

export default function ChambreDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useLoad(() => api.get(`/chambres/${id}`), [id]);

  if (loading) return <Loading />;
  if (error) return (
    <>
      <Link to="/chambres" className="back-link">← Retour aux chambres</Link>
      <ErrorBox message={error} onRetry={reload} />
    </>
  );

  // ✅ Le backend renvoie directement { ..., occupants, equipements } (à plat)
  const c = data?.chambre ?? data;
  const occupants = data?.occupants ?? [];
  const equipements = data?.equipements ?? [];

  if (!c || !c.id) {
    return (
      <>
        <Link to="/chambres" className="back-link">← Retour aux chambres</Link>
        <Empty>Impossible de charger cette chambre.</Empty>
      </>
    );
  }

  const capacite = c.capacite_lits || c.capacite || occupants.length;
  const litsLibres = Math.max(0, capacite - occupants.length);

  return (
    <>
      <Link to="/chambres" className="back-link">← Retour aux chambres</Link>

      <PageHeader
        title={`Chambre ${c.numero}`}
        subtitle={`${c.batiments?.nom || c.batiment_nom || '—'} · Étage ${c.etage ?? 0}`}
        actions={<Badge value={c.etat} text={label(ETATS_CHAMBRE, c.etat)} />}
      />

      {/* Infos générales */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2>Informations générales</h2>
        <div className="info-grid">
          <div className="info"><span>Bâtiment</span><strong>{c.batiments?.nom || c.batiment_nom || '—'}</strong></div>
          <div className="info"><span>Type</span><strong>{label(TYPE_CHAMBRE, c.type)}</strong></div>
          <div className="info"><span>Étage</span><strong>{c.etage ?? 0}</strong></div>
          <div className="info"><span>Capacité</span><strong>{capacite} lit{capacite > 1 ? 's' : ''}</strong></div>
          <div className="info"><span>État</span><strong>{label(ETATS_CHAMBRE, c.etat)}</strong></div>
          {c.secteurs?.nom && (
            <div className="info"><span>Secteur</span><strong>{c.secteurs.nom}</strong></div>
          )}
        </div>
      </div>

      {/* Occupants */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2>Occupants ({occupants.length} / {capacite})</h2>
        {occupants.length === 0 ? (
          <Empty>Aucun stagiaire dans cette chambre.</Empty>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {occupants.map((o) => (
              <Link
                key={o.affectation_id || o.id}
                to={`/stagiaires/${o.id}`}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  border: '1px solid #e2e8f0',
                  borderRadius: '0.5rem',
                  padding: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '50%',
                    background: '#1f3a4d', color: 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, flexShrink: 0,
                  }}>
                    {(o.nom?.[0] || '?').toUpperCase()}{(o.prenom?.[0] || '').toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {o.grade && (
                      <span style={{ color: '#b8860b', fontSize: '0.72rem', fontWeight: 700, marginRight: '0.3rem' }}>
                        {o.grade}
                      </span>
                    )}
                    <strong style={{ display: 'block' }}>{o.nom} {o.prenom}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {o.nationalite || '—'}
                      {o.date_debut && ` · depuis ${fmtDate(o.date_debut)}`}
                    </div>
                    {o.matricule && o.matricule !== '—' && (
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                        Mat. {o.matricule}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
            {Array.from({ length: litsLibres }).map((_, i) => (
              <div key={`libre-${i}`} style={{
                border: '1px dashed #cbd5e1', padding: '0.75rem',
                borderRadius: '0.5rem', color: '#64748b', textAlign: 'center',
              }}>
                + Lit libre
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Équipements */}
      {equipements.length > 0 && (
        <div className="card">
          <h2>Équipements</h2>
          <div style={{ display: 'grid', gap: '0.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
            {equipements.map((eq) => {
              const present = eq.present !== undefined ? eq.present : (eq.etat === 'present');
              return (
                <div key={eq.id} style={{
                  padding: '0.6rem', border: '1px solid #e2e8f0', borderRadius: '0.4rem',
                  background: present ? '#f0fdf4' : '#fef2f2',
                }}>
                  <strong>{eq.equipements?.icone || ''} {eq.equipements?.nom || eq.nom || 'Équipement'}</strong>
                  <div style={{ fontSize: '0.75rem', color: present ? '#15803d' : '#b91c1c' }}>
                    {present ? 'Présent' : 'Manquant'}
                    {eq.quantite && eq.quantite > 1 ? ` (×${eq.quantite})` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
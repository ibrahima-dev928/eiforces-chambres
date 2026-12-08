import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, Badge, Empty, FormModal, DataTable, useToast } from '../components/ui.jsx';
import { CATEGORIE_SIGNALEMENT, ETATS_CHAMBRE, PRIORITE, TYPE_BATIMENT, fmtDate, label } from '../constants.js';

const SEGMENTS = [
  ['disponibles', 'Disponibles', '#6f9d93'],
  ['occupees', 'Occupées', '#1f3a4d'],
  ['renovation', 'En rénovation', '#d3c3a0'],
  ['hors_service', 'Hors service', '#b9c3cb']
];
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const reste = (j) => (j === 1 ? 'Dernier jour' : `${j} jours restants`);

function BatimentCard({ b }) {
  const pct = b.total ? Math.round((b.occupees / b.total) * 100) : 0;
  return (
    <article className="bcard dcard">
      <header>
        <h2>{b.nom}</h2>
        <Badge value="info" text={label(TYPE_BATIMENT, b.type)} />
      </header>

      <div className="occ">
        <strong>{b.occupees}</strong> occupée(s) sur <strong>{b.total}</strong> chambre(s) enregistrée(s)
        <span className="muted"> — {pct} %</span>
      </div>
      <div className="split-bar" role="img" aria-label={`${b.occupees} chambres occupées sur ${b.total}`}>
        {SEGMENTS.map(([key, , color]) => (
          <i key={key} style={{ width: b.total ? `${(b[key] / b.total) * 100}%` : 0, background: color }} />
        ))}
      </div>
      <div className="counts">
        <span><b>{b.disponibles}</b> disponibles</span>
        {b.renovation > 0 && <span><b>{b.renovation}</b> en rénovation</span>}
        {b.hors_service > 0 && <span><b>{b.hors_service}</b> hors service</span>}
        <span><b>{b.lits}</b> lits</span>
      </div>

      <div>
        <span className="muted" style={{ fontSize: '0.82rem' }}>Gérant(s) en permanence</span>
        <div className="pills" style={{ marginTop: '0.3rem' }}>
          {b.gerants.length === 0 && <Badge value="suspendu" text="Aucun gérant aujourd'hui" />}
          {b.gerants.map((g) => (
            <span key={g.permanence_id} className="pill">
              {g.nom} <small>· jusqu'au {fmtDate(g.date_fin)}</small>
            </span>
          ))}
        </div>
        {b.prochaine && (
          <small className="muted">Prochaine relève : {b.prochaine.nom}, à partir du {fmtDate(b.prochaine.date_debut)}</small>
        )}
      </div>

      {b.total > 0 && (
        <details className="rooms">
          <summary>Voir les {b.total} chambre(s)</summary>
          <div className="rooms-grid">
            {b.chambres.map((c) => (
              <span key={c.id} className={`ch ch-${c.etat}`} title={`${c.numero} — ${label(ETATS_CHAMBRE, c.etat)}`}>{c.numero}</span>
            ))}
          </div>
        </details>
      )}
    </article>
  );
}

export default function Dashboard() {
  const { user, permanence, refreshPermanence } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const estGerant = user?.role === 'gestionnaire';
  const [releveFor, setReleveFor] = useState(null);
  const [searchQ, setSearchQ] = useState('');

  const { data, loading, error, reload } = useLoad(
    () => Promise.all([
      api.get('/dashboard/details'),
      api.get('/signalements?statut=ouvert'),
      api.get('/affectations'),
      isAdmin ? api.get('/permanences/releves?non_lus=1') : Promise.resolve([])
    ]),
    [user?.role]
  );

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQ.trim();
    if (q.length >= 2) {
      navigate(`/stagiaires?q=${encodeURIComponent(q)}`);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const [d, sigAll, affAll, releves] = data;
  const ids = new Set(d.batiments.flatMap((b) => b.chambres.map((c) => c.id)));
  const signalements = estGerant ? sigAll.filter((s) => ids.has(s.chambre_id)) : sigAll;
  const affectations = (estGerant ? affAll.filter((a) => ids.has(a.chambre_id)) : affAll)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);
  const gerants = d.batiments.flatMap((b) => b.gerants.map((g) => ({ ...g, id: g.permanence_id, batiment: b.nom })));
  const sansGerant = d.batiments.filter((b) => b.gerants.length === 0);

  async function envoyerReleve(v) {
    await api.post('/permanences/releves', { permanence_id: releveFor.id, resume: v.resume, problemes: v.problemes });
    toast('Relève envoyée à l\'administrateur');
    setReleveFor(null);
    await refreshPermanence();
  }

  async function marquerLue(r) {
    try {
      await api.patch(`/permanences/releves/${r.id}/lu`);
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle="Vue d'ensemble de l'hébergement" />

      {/* ✅ BARRE DE RECHERCHE RAPIDE — redirige vers /stagiaires?q=... */}
      <form
        onSubmit={handleSearch}
        className="card"
        style={{ marginBottom: '1.25rem', padding: '1rem' }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="🔍 Rechercher un stagiaire (nom, matricule, grade, nationalité...)"
            style={{
              flex: 1,
              padding: '0.7rem 1rem',
              border: '1px solid #cbd5e1',
              borderRadius: '0.5rem',
              fontSize: '0.95rem',
              outline: 'none'
            }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={searchQ.trim().length < 2}
          >
            Rechercher
          </button>
        </div>
        <small className="muted" style={{ display: 'block', marginTop: '0.4rem', fontSize: '0.78rem' }}>
          Tapez au moins 2 caractères pour lancer la recherche.
        </small>
      </form>

      {/* ----- Bandeau du gérant ----- */}
      {estGerant && permanence?.active && (
        <div className="notice notice-info notice-row">
          <span>
            Permanence en cours : <strong>{permanence.active.batiment_nom}</strong>, jusqu'au {fmtDate(permanence.active.date_fin)} ({reste(permanence.active.jours_restants)}).
            {permanence.active.note && ` Consigne : ${permanence.active.note}`}
          </span>
          {permanence.active.releve_envoyee
            ? <Badge value="ok" text="Relève envoyée" />
            : <button className="btn btn-ghost btn-sm" onClick={() => setReleveFor(permanence.active)}>Envoyer ma relève</button>}
        </div>
      )}
      {estGerant && permanence?.a_relever && (
        <div className="notice notice-warn notice-row">
          <span>Votre permanence à <strong>{permanence.a_relever.batiment_nom}</strong> s'est terminée le {fmtDate(permanence.a_relever.date_fin)} : n'oubliez pas d'envoyer votre relève.</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setReleveFor(permanence.a_relever)}>Envoyer ma relève</button>
        </div>
      )}

      {/* ----- Alertes de l'administrateur ----- */}
      {isAdmin && sansGerant.length > 0 && (
        <div className="notice notice-warn">
          Aucun gérant en permanence aujourd'hui : <strong>{sansGerant.map((b) => b.nom).join(', ')}</strong>.
        </div>
      )}

      {/* ----- Chiffres clés ----- */}
      <div className="stats">
        <div className="stat">
          <span>Chambres enregistrées</span>
          <strong>{d.totaux.chambres}</strong>
          <small>dans {pluriel(d.totaux.batiments, 'bâtiment')}</small>
        </div>
        <div className="stat">
          <span>Chambres occupées</span>
          <strong>{d.totaux.occupees} sur {d.totaux.chambres}</strong>
          <small>Taux d'occupation : {d.taux_occupation} %</small>
        </div>
        <div className="stat">
          <span>Stagiaires logés</span>
          <strong>{d.totaux.stagiaires_loges}</strong>
          <small>{d.totaux.lits} lits au total</small>
        </div>
        <div className="stat">
          <span>Signalements ouverts</span>
          <strong>{d.totaux.signalements_ouverts}</strong>
          <small>{d.totaux.renovations_en_cours} rénovation(s) en cours</small>
        </div>
        {isAdmin && (
          <div className="stat">
            <span>Gérants en permanence</span>
            <strong>{gerants.length}</strong>
            <small>{pluriel(sansGerant.length, 'bâtiment')} sans gérant</small>
          </div>
        )}
      </div>

      {/* ----- Relèves à lire (admin) ----- */}
      {isAdmin && (
        <>
          <h2 className="section-title">Relèves des gérants <span>{releves.length ? `${releves.length} à lire` : 'tout est lu'}</span></h2>
          {releves.length === 0 ? <Empty>Aucune nouvelle relève.</Empty> : releves.map((r) => (
            <div key={r.id} className="releve">
              <header>
                <strong>{r.batiment_nom} — {r.gerant_nom}</strong>
                <span className="muted">Permanence du {fmtDate(r.date_debut)} au {fmtDate(r.date_fin)} · envoyée le {fmtDate(r.created_at)}</span>
              </header>
              <p>{r.resume}</p>
              {r.problemes && <p className="probleme">Problèmes signalés : {r.problemes}</p>}
              <div><button className="btn btn-ghost btn-sm" onClick={() => marquerLue(r)}>Marquer comme lue</button></div>
            </div>
          ))}
        </>
      )}

      {/* ----- Gérants en permanence (admin) ----- */}
      {isAdmin && (
        <>
          <h2 className="section-title">Gérants en permanence aujourd'hui</h2>
          <DataTable
            rows={gerants}
            empty="Aucun gérant n'est en permanence aujourd'hui."
            columns={[
              { label: 'Gérant', render: (g) => <strong>{g.nom}</strong> },
              { label: 'Bâtiment', render: (g) => g.batiment },
              { label: 'Période', render: (g) => `${fmtDate(g.date_debut)} → ${fmtDate(g.date_fin)}` },
              { label: 'Reste', render: (g) => <Badge value={g.jours_restants <= 1 ? 'suspendu' : 'actif'} text={reste(g.jours_restants)} /> }
            ]}
          />
        </>
      )}

      {/* ----- Détail par bâtiment ----- */}
      <h2 className="section-title">
        Détail par bâtiment
        <span>{pluriel(d.totaux.chambres, 'chambre')} enregistrée{d.totaux.chambres > 1 ? 's' : ''} dans {pluriel(d.totaux.batiments, 'bâtiment')}</span>
      </h2>
      {d.batiments.length === 0 ? (
        <Empty>{estGerant ? "Aucun bâtiment à afficher : vous n'avez pas de permanence en cours." : 'Aucun bâtiment enregistré.'}</Empty>
      ) : (
        <div className="cards">{d.batiments.map((b) => <BatimentCard key={b.id} b={b} />)}</div>
      )}

      {/* ----- Activité récente ----- */}
      <div className="grid-2" style={{ marginTop: '1.75rem' }}>
        <div className="card">
          <h2>Signalements ouverts</h2>
          {signalements.length === 0 ? <Empty>Aucun signalement ouvert.</Empty> : (
            <ul className="list">
              {signalements.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <div>
                    <strong>{label(CATEGORIE_SIGNALEMENT, s.categorie)}</strong>
                    <span className="cell-sub">{s.chambres ? `${s.chambres.batiments?.nom ?? ''} — ${s.chambres.numero}` : 'Chambre non précisée'}</span>
                  </div>
                  <Badge value={s.priorite} text={label(PRIORITE, s.priorite)} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>Dernières affectations</h2>
          {affectations.length === 0 ? <Empty>Aucune affectation pour le moment.</Empty> : (
            <ul className="list">
              {affectations.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.stagiaires ? `${a.stagiaires.prenom} ${a.stagiaires.nom}` : '—'}</strong>
                    <span className="cell-sub">{a.chambres ? `${a.chambres.batiments?.nom ?? ''} — ${a.chambres.numero}` : '—'}</span>
                  </div>
                  <span className="muted">{fmtDate(a.date_debut)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {releveFor && (
        <FormModal
          title={`Ma relève — ${releveFor.batiment_nom}`}
          fields={[
            { name: 'resume', label: 'Compte rendu de ma permanence', type: 'textarea', required: true, wide: true, placeholder: 'Ce qui s\'est passé, l\'état général du bâtiment…' },
            { name: 'problemes', label: 'Problèmes à transmettre (facultatif)', type: 'textarea', wide: true, placeholder: 'Pannes, chambres à surveiller, stagiaires à suivre…' }
          ]}
          submitLabel="Envoyer à l'administrateur"
          onSubmit={envoyerReleve}
          onClose={() => setReleveFor(null)}
        />
      )}
    </>
  );
}
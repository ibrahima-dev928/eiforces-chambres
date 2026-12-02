import { api } from '../api.js';
import { useScope } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, Badge, Empty } from '../components/ui.jsx';
import { CATEGORIE_SIGNALEMENT, fmtDate, label, PRIORITE } from '../constants.js';

const SEGMENTS = [
  ['disponibles', 'Disponibles', '#6f9d93'],
  ['occupees', 'Occupées', '#1f3a4d'],
  ['renovation', 'En rénovation', '#d3c3a0'],
  ['hors_service', 'Hors service', '#b9c3cb']
];

export default function Dashboard() {
  const scope = useScope();
  const { data, loading, error, reload } = useLoad(() =>
    Promise.all([api.get('/dashboard'), api.get('/signalements?statut=ouvert'), api.get('/affectations'), api.get('/chambres')])
  );

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const [statsAll, sigAll, affAll, chAll] = data;
  let stats = statsAll;
  let signalements = sigAll;
  let affectations = affAll;

  // Gérant : on recalcule les chiffres pour son seul bâtiment
  if (scope) {
    const ch = chAll.filter((c) => c.batiment_id === scope);
    const ids = new Set(ch.map((c) => c.id));
    const n = (e) => ch.filter((c) => c.etat === e).length;
    affectations = affAll.filter((a) => ids.has(a.chambre_id));
    signalements = sigAll.filter((s) => ids.has(s.chambre_id));
    const actives = affectations.filter((a) => a.statut === 'active').length;
    stats = {
      totaux: { batiments: 1, chambres: ch.length, stagiaires: actives },
      chambres: { disponibles: n('disponible'), occupees: n('occupee'), renovation: n('renovation'), hors_service: n('hors_service') },
      affectations_actives: actives,
      signalements_ouverts: signalements.length,
      renovations_en_cours: n('renovation'),
      taux_occupation: ch.length ? Math.round((n('occupee') / ch.length) * 100) : 0
    };
  }
  const total = stats.totaux.chambres || 0;
  const recentes = [...affectations]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle="Vue d'ensemble de l'hébergement" />

      <div className="stats">
        <div className="stat"><span>Chambres</span><strong>{total}</strong><small>dans {stats.totaux.batiments} bâtiments</small></div>
        <div className="stat"><span>Taux d'occupation</span><strong>{stats.taux_occupation}%</strong><small>{stats.chambres.occupees} chambres occupées</small></div>
        <div className="stat"><span>Stagiaires</span><strong>{stats.totaux.stagiaires}</strong><small>{stats.affectations_actives} logés actuellement</small></div>
        <div className="stat"><span>Signalements ouverts</span><strong>{stats.signalements_ouverts}</strong><small>{stats.renovations_en_cours} rénovation(s) en cours</small></div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2>Répartition des chambres</h2>
        <div className="split-bar" role="img" aria-label="Répartition des chambres par état">
          {SEGMENTS.map(([key, , color]) => (
            <i key={key} style={{ width: total ? `${(stats.chambres[key] / total) * 100}%` : 0, background: color }} />
          ))}
        </div>
        <div className="legend">
          {SEGMENTS.map(([key, name, color]) => (
            <span key={key} style={{ '--c': color }}>{name} : <b>{stats.chambres[key]}</b></span>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Signalements ouverts</h2>
          {signalements.length === 0 ? <Empty>Aucun signalement ouvert.</Empty> : (
            <ul className="list">
              {signalements.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <div>
                    <strong>{label(CATEGORIE_SIGNALEMENT, s.categorie)}</strong>
                    <span className="cell-sub">
                      {s.chambres ? `${s.chambres.batiments?.nom ?? ''} — ${s.chambres.numero}` : 'Chambre non précisée'}
                    </span>
                  </div>
                  <Badge value={s.priorite} text={label(PRIORITE, s.priorite)} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>Dernières affectations</h2>
          {recentes.length === 0 ? <Empty>Aucune affectation pour le moment.</Empty> : (
            <ul className="list">
              {recentes.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.stagiaires ? `${a.stagiaires.prenom} ${a.stagiaires.nom}` : '—'}</strong>
                    <span className="cell-sub">
                      {a.chambres ? `${a.chambres.batiments?.nom ?? ''} — ${a.chambres.numero}` : '—'}
                    </span>
                  </div>
                  <span className="muted">{fmtDate(a.date_debut)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

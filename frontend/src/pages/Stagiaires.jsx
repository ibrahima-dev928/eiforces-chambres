import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { NATIONALITES, SEXE, STATUT_STAGIAIRE, clean, label } from '../constants.js';

const FIELDS = [
  { name: 'matricule', label: 'Matricule', required: true },
  { name: 'statut', label: 'Statut', type: 'select', options: STATUT_STAGIAIRE },
  { name: 'nom', label: 'Nom', required: true },
  { name: 'prenom', label: 'Prénom', required: true },
  { name: 'nationalite', label: 'Nationalité', suggestions: NATIONALITES, placeholder: 'Ex. Camerounaise' },
  { name: 'sexe', label: 'Sexe', type: 'select', placeholder: 'Non précisé', options: SEXE },
  { name: 'date_naissance', label: 'Date de naissance', type: 'date' },
  { name: 'telephone', label: 'Téléphone', type: 'tel' },
  { name: 'email', label: 'E-mail', type: 'email' },
  { name: 'promotion', label: 'Promotion' },
  { name: 'specialite', label: 'Spécialité' }
];
const KEYS = FIELDS.map((f) => f.name);

export default function Stagiaires() {
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('');
  const [nationalite, setNationalite] = useState('');
  const { data, loading, error, reload } = useLoad(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (statut) p.set('statut', statut);
    if (nationalite) p.set('nationalite', nationalite);
    return Promise.all([api.get(`/stagiaires${p.toString() ? `?${p}` : ''}`), api.get('/stagiaires/nationalites')]);
  }, [q, statut, nationalite]);
  const [form, setForm] = useState(null);
  const toast = useToast();

  const stagiaires = data?.[0] ?? [];
  const repartition = data?.[1];

  async function save(v) {
    const body = clean(Object.fromEntries(KEYS.map((k) => [k, v[k] ?? ''])));
    body.statut = body.statut || 'actif';
    if (form.id) await api.put(`/stagiaires/${form.id}`, body);
    else await api.post('/stagiaires', body);
    toast(form.id ? 'Stagiaire modifié' : 'Stagiaire ajouté');
    setForm(null);
    reload();
  }

  async function remove(s) {
    if (!window.confirm(`Supprimer ${s.prenom} ${s.nom} ?\n\nAttention : son historique de chambres sera aussi supprimé. Pour le conserver, passez plutôt son statut à « Sorti ».`)) return;
    try {
      await api.del(`/stagiaires/${s.id}`);
      toast('Stagiaire supprimé');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const columns = [
    {
      label: 'Stagiaire',
      render: (s) => (
        <>
          <Link className="lien-nom" to={`/stagiaires/${s.id}`}>{s.prenom} {s.nom}</Link>
          <span className="cell-sub">{s.matricule}</span>
        </>
      )
    },
    { label: 'Nationalité', render: (s) => s.nationalite || '—' },
    { label: 'Promotion', render: (s) => s.promotion || '—' },
    {
      label: 'Logement actuel',
      render: (s) => s.logement_actuel
        ? <><strong>{s.logement_actuel.batiment_nom}</strong><span className="cell-sub">Chambre {s.logement_actuel.chambre_numero}</span></>
        : <span className="muted">Non logé</span>
    },
    { label: 'Statut', render: (s) => <Badge value={s.statut} text={label(STATUT_STAGIAIRE, s.statut)} /> },
    {
      label: 'Actions',
      render: (s) => (
        <div className="row-actions">
          <Link className="btn btn-ghost btn-sm" to={`/stagiaires/${s.id}`}>Fiche</Link>
          <button className="btn btn-ghost btn-sm" onClick={() => setForm(s)}>Modifier</button>
          <button className="btn btn-danger btn-sm" onClick={() => remove(s)}>Supprimer</button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader title="Stagiaires" subtitle="Annuaire, nationalités et historique des chambres">
        <button className="btn btn-primary" onClick={() => setForm({})}>Nouveau stagiaire</button>
      </PageHeader>

      {repartition && repartition.nationalites.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h2>Répartition par nationalité <span className="muted" style={{ fontWeight: 400, fontSize: '0.85rem' }}>({repartition.total} stagiaire{repartition.total > 1 ? 's' : ''}{repartition.sans_nationalite ? `, ${repartition.sans_nationalite} sans nationalité renseignée` : ''})</span></h2>
          <div className="pills">
            {repartition.nationalites.map((n) => (
              <button
                key={n.nationalite}
                type="button"
                className={`pill pill-btn ${nationalite === n.nationalite ? 'pill-on' : ''}`}
                onClick={() => setNationalite(nationalite === n.nationalite ? '' : n.nationalite)}
                aria-pressed={nationalite === n.nationalite}
              >
                {n.nationalite} <small>· {n.total}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="filters">
        <input placeholder="Nom, prénom, matricule ou nationalité…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un stagiaire" />
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUT_STAGIAIRE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={nationalite} onChange={(e) => setNationalite(e.target.value)} aria-label="Filtrer par nationalité">
          <option value="">Toutes les nationalités</option>
          {(repartition?.nationalites ?? []).map((n) => <option key={n.nationalite} value={n.nationalite}>{n.nationalite} ({n.total})</option>)}
        </select>
      </div>

      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={stagiaires} empty="Aucun stagiaire trouvé." />}

      {form && (
        <FormModal
          title={form.id ? 'Modifier le stagiaire' : 'Nouveau stagiaire'}
          fields={FIELDS}
          initial={{ statut: 'actif', ...form }}
          onSubmit={save}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
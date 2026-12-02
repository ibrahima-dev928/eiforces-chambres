import { useState } from 'react';
import { api } from '../api.js';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { SEXE, STATUT_STAGIAIRE, clean, label } from '../constants.js';

const FIELDS = [
  { name: 'matricule', label: 'Matricule', required: true },
  { name: 'statut', label: 'Statut', type: 'select', options: STATUT_STAGIAIRE },
  { name: 'nom', label: 'Nom', required: true },
  { name: 'prenom', label: 'Prénom', required: true },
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
  const { data, loading, error, reload } = useLoad(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (statut) p.set('statut', statut);
    return api.get(`/stagiaires${p.toString() ? `?${p}` : ''}`);
  }, [q, statut]);
  const [form, setForm] = useState(null);
  const toast = useToast();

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
    if (!window.confirm(`Supprimer ${s.prenom} ${s.nom} ?`)) return;
    try {
      await api.del(`/stagiaires/${s.id}`);
      toast('Stagiaire supprimé');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const columns = [
    { label: 'Stagiaire', render: (s) => <><strong>{s.prenom} {s.nom}</strong><span className="cell-sub">{s.matricule}</span></> },
    { label: 'Promotion', render: (s) => s.promotion || '—' },
    { label: 'Spécialité', render: (s) => s.specialite || '—' },
    { label: 'Contact', render: (s) => s.telephone || s.email || '—' },
    { label: 'Statut', render: (s) => <Badge value={s.statut} text={label(STATUT_STAGIAIRE, s.statut)} /> },
    {
      label: 'Actions',
      render: (s) => (
        <div className="row-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setForm(s)}>Modifier</button>
          <button className="btn btn-danger btn-sm" onClick={() => remove(s)}>Supprimer</button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader title="Stagiaires" subtitle="Annuaire des stagiaires">
        <button className="btn btn-primary" onClick={() => setForm({})}>Nouveau stagiaire</button>
      </PageHeader>

      <div className="filters">
        <input placeholder="Nom, prénom ou matricule…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un stagiaire" />
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUT_STAGIAIRE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={data ?? []} empty="Aucun stagiaire trouvé." />}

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

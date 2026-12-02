import { useMemo, useState } from 'react';
import { api } from '../api.js';
import { useScope } from '../context/AuthContext.jsx';
import { attachPhoto } from '../photos.js';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { ETATS_CHAMBRE, TYPE_CHAMBRE, clean, label } from '../constants.js';

export default function Chambres() {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.get('/chambres'), api.get('/batiments')]));
  const [q, setQ] = useState('');
  const [batiment, setBatiment] = useState('');
  const [etat, setEtat] = useState('');
  const [form, setForm] = useState(null);
  const toast = useToast();
  const scope = useScope();

  const chambres = (data?.[0] ?? []).filter((c) => !scope || c.batiment_id === scope);
  const batiments = (data?.[1] ?? []).filter((b) => !scope || b.id === scope);

  const rows = useMemo(
    () =>
      chambres.filter(
        (c) =>
          (!batiment || c.batiment_id === batiment) &&
          (!etat || c.etat === etat) &&
          (!q || String(c.numero).toLowerCase().includes(q.toLowerCase()))
      ),
    [chambres, q, batiment, etat]
  );

  const fields = [
    { name: 'batiment_id', label: 'Bâtiment', type: 'select', required: true, placeholder: 'Choisir…', options: batiments.map((b) => [b.id, b.nom]) },
    { name: 'numero', label: 'Numéro', required: true },
    { name: 'etage', label: 'Étage', type: 'number' },
    { name: 'type', label: 'Type', type: 'select', required: true, options: TYPE_CHAMBRE },
    { name: 'capacite_lits', label: 'Nombre de lits', type: 'number', required: true },
    { name: 'a_clim', label: 'Climatiseur', type: 'checkbox' },
    { name: 'a_frigo', label: 'Réfrigérateur', type: 'checkbox' },
    { name: 'a_tele', label: 'Télévision', type: 'checkbox' },
    { name: 'est_suite', label: 'Suite', type: 'checkbox' },
    { name: 'notes', label: 'Notes', type: 'textarea', wide: true },
    { name: 'photo', label: 'Photo de la chambre (facultatif)', type: 'file', current: 'photo_url' }
  ];

  async function save(v) {
    const body = clean({
      batiment_id: v.batiment_id, numero: String(v.numero).trim(),
      etage: v.etage === '' || v.etage == null ? 0 : Number(v.etage),
      type: v.type, capacite_lits: Math.max(1, Number(v.capacite_lits) || 1),
      a_clim: !!v.a_clim, a_frigo: !!v.a_frigo, a_tele: !!v.a_tele, est_suite: !!v.est_suite, notes: v.notes
    });
    const saved = form.id ? await api.put(`/chambres/${form.id}`, body) : await api.post('/chambres', body);
    try {
      await attachPhoto('chambre', saved.id, v.photo, `/chambres/${saved.id}`);
      toast(form.id ? 'Chambre modifiée' : 'Chambre créée');
    } catch (e) {
      toast(`Chambre enregistrée, mais la photo n'a pas été envoyée : ${e.message}`, 'bad');
    }
    setForm(null);
    reload();
  }

  async function changeEtat(c, value) {
    try {
      await api.patch(`/chambres/${c.id}/etat`, { etat: value });
      toast('État mis à jour');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function remove(c) {
    if (!window.confirm(`Supprimer la chambre ${c.numero} ?`)) return;
    try {
      await api.del(`/chambres/${c.id}`);
      toast('Chambre supprimée');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const columns = [
    { label: 'Chambre', render: (c) => <><strong>{c.numero}</strong><span className="cell-sub">{c.batiments?.nom}</span></> },
    { label: 'Photo', render: (c) => c.photo_url
        ? <a href={c.photo_url} target="_blank" rel="noreferrer"><img className="thumb" src={c.photo_url} alt={`Chambre ${c.numero}`} /></a>
        : '—' },
    { label: 'Étage', render: (c) => c.etage ?? '—' },
    { label: 'Type', render: (c) => label(TYPE_CHAMBRE, c.type) },
    { label: 'Lits', render: (c) => c.capacite_lits },
    { label: 'Confort', render: (c) => [c.a_clim && 'Clim', c.a_frigo && 'Frigo', c.a_tele && 'TV'].filter(Boolean).join(', ') || '—' },
    { label: 'État', render: (c) => <Badge value={c.etat} text={label(ETATS_CHAMBRE, c.etat)} /> },
    {
      label: 'Actions',
      render: (c) => (
        <div className="row-actions">
          <select value={c.etat} onChange={(e) => changeEtat(c, e.target.value)} aria-label={`État de la chambre ${c.numero}`}>
            {ETATS_CHAMBRE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm" onClick={() => setForm(c)}>Modifier</button>
          <button className="btn btn-danger btn-sm" onClick={() => remove(c)}>Supprimer</button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader title="Chambres" subtitle={`${rows.length} chambre(s) affichée(s)`}>
        <button className="btn btn-primary" onClick={() => setForm({})} disabled={!batiments.length}>Nouvelle chambre</button>
      </PageHeader>

      <div className="filters">
        <input placeholder="Rechercher un numéro…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un numéro" />
        <select value={batiment} onChange={(e) => setBatiment(e.target.value)} aria-label="Filtrer par bâtiment">
          <option value="">Tous les bâtiments</option>
          {batiments.map((b) => <option key={b.id} value={b.id}>{b.nom}</option>)}
        </select>
        <select value={etat} onChange={(e) => setEtat(e.target.value)} aria-label="Filtrer par état">
          <option value="">Tous les états</option>
          {ETATS_CHAMBRE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={rows} empty="Aucune chambre ne correspond à votre recherche." />}

      {form && (
        <FormModal
          title={form.id ? `Modifier la chambre ${form.numero}` : 'Nouvelle chambre'}
          fields={fields}
          initial={{ type: 'double', capacite_lits: 2, etage: 0, ...form }}
          onSubmit={save}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}

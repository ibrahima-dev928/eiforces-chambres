import { useState } from 'react';
import { api } from '../api.js';
import { useScope } from '../context/AuthContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { CATEGORIE_SIGNALEMENT, PRIORITE, STATUT_SIGNALEMENT, clean, fmtDate, label } from '../constants.js';

export default function Signalements() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.get('/signalements'), api.get('/chambres')]));
  const [statut, setStatut] = useState('');
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const scope = useScope();

  const chambres = (data?.[1] ?? []).filter((c) => !scope || c.batiment_id === scope);
  const mesIds = new Set(chambres.map((c) => c.id));
  const signalements = (data?.[0] ?? []).filter((s) => !scope || mesIds.has(s.chambre_id));
  const rows = signalements.filter((s) => !statut || s.statut === statut);

  const fields = [
    { name: 'chambre_id', label: 'Chambre concernée', type: 'select', wide: true, placeholder: 'Non précisée', options: chambres.map((c) => [c.id, `${c.batiments?.nom ?? ''} — ${c.numero}`]) },
    { name: 'categorie', label: 'Catégorie', type: 'select', required: true, options: CATEGORIE_SIGNALEMENT },
    { name: 'priorite', label: 'Priorité', type: 'select', options: PRIORITE },
    { name: 'description', label: 'Description du problème', type: 'textarea', required: true, wide: true }
  ];

  async function save(v) {
    await api.post('/signalements', clean({
      chambre_id: v.chambre_id, auteur_nom: user?.nom, categorie: v.categorie,
      priorite: v.priorite || 'normale', description: v.description
    }));
    toast('Signalement enregistré');
    setOpen(false);
    reload();
  }

  async function changeStatut(s, value) {
    try {
      await api.patch(`/signalements/${s.id}`, { statut: value });
      toast('Statut mis à jour');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function remove(s) {
    if (!window.confirm('Supprimer ce signalement ?')) return;
    try {
      await api.del(`/signalements/${s.id}`);
      toast('Signalement supprimé');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const columns = [
    { label: 'Date', render: (s) => fmtDate(s.created_at) },
    { label: 'Chambre', render: (s) => (s.chambres ? <><strong>{s.chambres.numero}</strong><span className="cell-sub">{s.chambres.batiments?.nom}</span></> : '—') },
    { label: 'Problème', render: (s) => <><strong>{label(CATEGORIE_SIGNALEMENT, s.categorie)}</strong><span className="cell-sub">{s.description}</span></> },
    { label: 'Priorité', render: (s) => <Badge value={s.priorite} text={label(PRIORITE, s.priorite)} /> },
    {
      label: 'Statut',
      render: (s) => (
        <select value={s.statut} onChange={(e) => changeStatut(s, e.target.value)} aria-label="Changer le statut">
          {STATUT_SIGNALEMENT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      )
    },
    { label: 'Actions', render: (s) => <button className="btn btn-danger btn-sm" onClick={() => remove(s)}>Supprimer</button> }
  ];

  return (
    <>
      <PageHeader title="Signalements" subtitle="Pannes et problèmes signalés dans les chambres">
        <button className="btn btn-primary" onClick={() => setOpen(true)}>Nouveau signalement</button>
      </PageHeader>

      <div className="filters">
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUT_SIGNALEMENT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={rows} empty="Aucun signalement." />}

      {open && (
        <FormModal title="Nouveau signalement" fields={fields} initial={{ categorie: 'electricite', priorite: 'normale' }} onSubmit={save} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

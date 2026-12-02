import { useState } from 'react';
import { api } from '../api.js';
import { useScope } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { STATUT_RENOVATION, clean, fmtDate, label } from '../constants.js';

export default function Renovations() {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.get('/renovations'), api.get('/chambres')]));
  const [statut, setStatut] = useState('');
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const scope = useScope();

  const chambres = (data?.[1] ?? []).filter((c) => !scope || c.batiment_id === scope);
  const mesIds = new Set(chambres.map((c) => c.id));
  const renovations = (data?.[0] ?? []).filter((r) => !scope || mesIds.has(r.chambre_id));
  const rows = renovations.filter((r) => !statut || r.statut === statut);

  const fields = [
    { name: 'chambre_id', label: 'Chambre', type: 'select', required: true, wide: true, placeholder: 'Choisir une chambre…', options: chambres.map((c) => [c.id, `${c.batiments?.nom ?? ''} — ${c.numero}`]) },
    { name: 'description', label: 'Travaux à réaliser', type: 'textarea', required: true, wide: true },
    { name: 'date_debut', label: 'Date de début', type: 'date', required: true },
    { name: 'date_fin', label: 'Fin prévue', type: 'date' },
    { name: 'statut', label: 'Statut', type: 'select', options: STATUT_RENOVATION },
    { name: 'cout', label: 'Coût estimé (FCFA)', type: 'number' }
  ];

  async function save(v) {
    const body = clean({
      chambre_id: v.chambre_id, description: v.description, date_debut: v.date_debut, date_fin: v.date_fin,
      statut: v.statut || 'planifiee', cout: v.cout === '' || v.cout == null ? '' : Number(v.cout)
    });
    await api.post('/renovations', body);
    toast('Rénovation enregistrée');
    setOpen(false);
    reload();
  }

  async function terminer(r) {
    try {
      await api.patch(`/renovations/${r.id}`, { statut: 'terminee', date_fin: new Date().toISOString().slice(0, 10) });
      toast('Rénovation terminée — la chambre est de nouveau disponible');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const columns = [
    { label: 'Chambre', render: (r) => <><strong>{r.chambres?.numero ?? '—'}</strong><span className="cell-sub">{r.chambres?.batiments?.nom}</span></> },
    { label: 'Travaux', render: (r) => r.description },
    { label: 'Période', render: (r) => `${fmtDate(r.date_debut)} → ${fmtDate(r.date_fin)}` },
    { label: 'Coût', render: (r) => (r.cout != null ? `${Number(r.cout).toLocaleString('fr-FR')} FCFA` : '—') },
    { label: 'Statut', render: (r) => <Badge value={r.statut} text={label(STATUT_RENOVATION, r.statut)} /> },
    {
      label: 'Actions',
      render: (r) => r.statut !== 'terminee'
        ? <button className="btn btn-ghost btn-sm" onClick={() => terminer(r)}>Marquer terminée</button>
        : null
    }
  ];

  return (
    <>
      <PageHeader title="Rénovations" subtitle="Suivi des travaux dans les chambres">
        <button className="btn btn-primary" onClick={() => setOpen(true)} disabled={!chambres.length}>Nouvelle rénovation</button>
      </PageHeader>

      <div className="filters">
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUT_RENOVATION.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={rows} empty="Aucune rénovation enregistrée." />}

      {open && (
        <FormModal title="Nouvelle rénovation" fields={fields} initial={{ statut: 'en_cours' }} onSubmit={save} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

import { useState } from 'react';
import { api } from '../api.js';
import { useScope } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { fmtDate } from '../constants.js';

const STATUTS = [['', 'Toutes'], ['active', 'En cours'], ['terminee', 'Terminées']];

export default function Affectations() {
  const { data, loading, error, reload } = useLoad(() =>
    Promise.all([api.get('/affectations'), api.get('/stagiaires?statut=actif'), api.get('/chambres')])
  );
  const [statut, setStatut] = useState('active');
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const scope = useScope();

  const toutesAffectations = data?.[0] ?? [];
  const stagiaires = data?.[1] ?? [];
  const chambres = (data?.[2] ?? []).filter((c) => !scope || c.batiment_id === scope);
  const mesIds = new Set(chambres.map((c) => c.id));
  const affectations = toutesAffectations.filter((a) => !scope || mesIds.has(a.chambre_id));
  const rows = affectations.filter((a) => !statut || a.statut === statut);

  // Un stagiaire déjà logé ne peut pas recevoir une seconde affectation
  const logés = new Set(toutesAffectations.filter((a) => a.statut === 'active').map((a) => a.stagiaire_id));

  const fields = [
    {
      name: 'stagiaire_id',
      label: 'Stagiaire',
      type: 'select',
      required: true,
      wide: true,
      placeholder: 'Choisir un stagiaire…',
      options: stagiaires
        .filter((s) => !logés.has(s.id))
        .map((s) => [s.id, `${s.grade ? s.grade + ' ' : ''}${s.prenom} ${s.nom} (${s.matricule})`])
    },
    {
      name: 'chambre_id',
      label: 'Chambre',
      type: 'select',
      required: true,
      wide: true,
      placeholder: 'Choisir une chambre…',
      options: chambres
        .filter((c) => c.etat === 'disponible' || c.etat === 'occupee')
        .map((c) => [c.id, `${c.batiments?.nom ?? ''} — ${c.numero} (${c.capacite_lits} lit${c.capacite_lits > 1 ? 's' : ''})`])
    },
    {
      name: 'date_debut',
      label: "Date d'entrée (début du séjour)",
      type: 'date',
      required: true
    },
    {
      name: 'date_fin',
      label: 'Date de sortie (fin du séjour)',
      type: 'date'
    },
    {
      name: 'notes',
      label: 'Notes (facultatif)',
      type: 'textarea',
      wide: true
    }
  ];

  async function save(v) {
    try {
      await api.post('/affectations', {
        stagiaire_id: v.stagiaire_id,
        chambre_id: v.chambre_id,
        date_debut: v.date_debut || new Date().toISOString().split('T')[0],
        date_fin: v.date_fin || null,
        notes: v.notes || null
      });
      toast('Stagiaire affecté');
      setOpen(false);
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function terminer(a) {
    if (!window.confirm(`Libérer ${a.stagiaires?.prenom ?? ''} ${a.stagiaires?.nom ?? ''} de sa chambre ?`)) return;
    try {
      await api.patch(`/affectations/${a.id}/terminer`);
      toast('Affectation terminée');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const columns = [
    { label: 'Stagiaire', render: (a) => <><strong>{a.stagiaires ? `${a.stagiaires.prenom} ${a.stagiaires.nom}` : '—'}</strong><span className="cell-sub">{a.stagiaires?.matricule}</span></> },
    { label: 'Chambre', render: (a) => <><strong>{a.chambres?.numero ?? '—'}</strong><span className="cell-sub">{a.chambres?.batiments?.nom}</span></> },
    { label: 'Début', render: (a) => fmtDate(a.date_debut) },
    { label: 'Fin', render: (a) => fmtDate(a.date_fin) },
    { label: 'Statut', render: (a) => <Badge value={a.statut} text={a.statut === 'active' ? 'En cours' : 'Terminée'} /> },
    {
      label: 'Actions',
      render: (a) => a.statut === 'active'
        ? <button className="btn btn-ghost btn-sm" onClick={() => terminer(a)}>Libérer la chambre</button>
        : null
    }
  ];

  return (
    <>
      <PageHeader title="Affectations" subtitle="Qui loge dans quelle chambre">
        <button className="btn btn-primary" onClick={() => setOpen(true)}>Nouvelle affectation</button>
      </PageHeader>

      <div className="filters">
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          {STATUTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={rows} empty="Aucune affectation à afficher." />}

      {open && (
        <FormModal
          title="Nouvelle affectation"
          fields={fields}
          initial={{
            date_debut: new Date().toISOString().split('T')[0],
            date_fin: ''
          }}
          submitLabel="Affecter"
          onSubmit={save}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
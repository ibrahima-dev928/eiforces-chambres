import { useState } from 'react';
import { api } from '../api.js';
import { useLoad, PageHeader, Loading, ErrorBox, Empty, FormModal, useToast } from '../components/ui.jsx';
import { clean } from '../constants.js';

const FIELDS = [
  { name: 'nom', label: 'Nom', required: true },
  { name: 'icone', label: 'Icône (emoji, facultatif)' }
];

export default function Equipements() {
  const { data, loading, error, reload } = useLoad(() => api.get('/equipements'));
  const [open, setOpen] = useState(false);
  const toast = useToast();

  async function save(v) {
    await api.post('/equipements', clean({ nom: v.nom.trim(), icone: v.icone }));
    toast('Équipement ajouté');
    setOpen(false);
    reload();
  }

  async function remove(e) {
    if (!window.confirm(`Supprimer « ${e.nom} » ?`)) return;
    try {
      await api.del(`/equipements/${e.id}`);
      toast('Équipement supprimé');
      reload();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }

  return (
    <>
      <PageHeader title="Équipements" subtitle="Catalogue du mobilier et des appareils">
        <button className="btn btn-primary" onClick={() => setOpen(true)}>Nouvel équipement</button>
      </PageHeader>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        data.length === 0 ? <Empty>Aucun équipement dans le catalogue.</Empty> : (
          <div className="chips">
            {data.map((e) => (
              <div key={e.id} className="chip">
                <span>{e.icone} {e.nom}</span>
                <button onClick={() => remove(e)} aria-label={`Supprimer ${e.nom}`}>×</button>
              </div>
            ))}
          </div>
        )}

      {open && <FormModal title="Nouvel équipement" fields={FIELDS} onSubmit={save} onClose={() => setOpen(false)} />}
    </>
  );
}

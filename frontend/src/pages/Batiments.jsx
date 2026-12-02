import { useState } from 'react';
import { api } from '../api.js';
import { useScope } from '../context/AuthContext.jsx';
import { attachPhoto } from '../photos.js';
import { useLoad, PageHeader, Loading, ErrorBox, Empty, Badge, FormModal, useToast } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { TYPE_BATIMENT, clean, label } from '../constants.js';

const FIELDS = [
  { name: 'nom', label: 'Nom du bâtiment', required: true, wide: true },
  { name: 'type', label: 'Type', type: 'select', options: TYPE_BATIMENT, required: true },
  { name: 'gerant_nom', label: 'Gérant' },
  { name: 'gerant_telephone', label: 'Téléphone du gérant', type: 'tel' },
  { name: 'adresse', label: 'Adresse' },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
  { name: 'photo', label: 'Photo du bâtiment', type: 'file', current: 'photo_url' }
];

export default function Batiments() {
  // L'API /batiments n'envoie que des totaux : on charge aussi les chambres pour compter par état.
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.get('/batiments'), api.get('/chambres')]));
  const [form, setForm] = useState(null); // null = fermé, {} = création, objet = modification
  const toast = useToast();
  const scope = useScope();
  const { user } = useAuth();
  const canEdit = ['admin', 'super_admin'].includes(user?.role);
  const canDelete = user?.role === 'super_admin';

  const batiments = (data?.[0] ?? []).filter((b) => !scope || b.id === scope);
  const chambres = data?.[1] ?? [];

  function stats(id) {
    const ch = chambres.filter((c) => c.batiment_id === id);
    const n = (etat) => ch.filter((c) => c.etat === etat).length;
    return {
      total: ch.length,
      lits: ch.reduce((sum, c) => sum + (Number(c.capacite_lits) || 0), 0),
      occupees: n('occupee'),
      disponibles: n('disponible'),
      renovation: n('renovation')
    };
  }

  async function save(v) {
    const body = clean({
      nom: v.nom, type: v.type || 'dortoir', description: v.description,
      gerant_nom: v.gerant_nom, gerant_telephone: v.gerant_telephone, adresse: v.adresse
    });
    const saved = form.id ? await api.put(`/batiments/${form.id}`, body) : await api.post('/batiments', body);
    try {
      await attachPhoto('batiment', saved.id, v.photo, `/batiments/${saved.id}`);
      toast(form.id ? 'Bâtiment modifié' : 'Bâtiment créé');
    } catch (e) {
      toast(`Bâtiment enregistré, mais la photo n'a pas été envoyée : ${e.message}`, 'bad');
    }
    setForm(null);
    reload();
  }

  async function remove(b) {
    if (!window.confirm(`Supprimer « ${b.nom} » et toutes ses chambres ?`)) return;
    try {
      await api.del(`/batiments/${b.id}`);
      toast('Bâtiment supprimé');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  return (
    <>
      <PageHeader title="Bâtiments" subtitle="Dortoirs, hôtels et résidences">
        {canEdit && <button className="btn btn-primary" onClick={() => setForm({})}>Nouveau bâtiment</button>}
      </PageHeader>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        batiments.length === 0 ? <Empty>Aucun bâtiment. Créez le premier pour commencer.</Empty> : (
          <div className="cards">
            {batiments.map((b) => {
              const s = stats(b.id);
              return (
                <article key={b.id} className="bcard">
                  {b.photo_url && <img className="bcard-photo" src={b.photo_url} alt={`Photo : ${b.nom}`} />}
                  <header>
                    <h2>{b.nom}</h2>
                    <Badge value="info" text={label(TYPE_BATIMENT, b.type)} />
                  </header>
                  {b.description && <p className="muted">{b.description}</p>}
                  <div className="meta">
                    {b.gerant_nom && <span>Gérant : {b.gerant_nom}{b.gerant_telephone ? ` (${b.gerant_telephone})` : ''}</span>}
                    {b.adresse && <span>{b.adresse}</span>}
                  </div>
                  <div className="counts">
                    <span><b>{s.total}</b> chambres</span>
                    <span><b>{s.lits}</b> lits</span>
                    <span><b>{s.occupees}</b> occupées</span>
                    <span><b>{s.disponibles}</b> disponibles</span>
                    {s.renovation > 0 && <span><b>{s.renovation}</b> en rénovation</span>}
                  </div>
                  <footer>
                    {canEdit && <button className="btn btn-ghost btn-sm" onClick={() => setForm(b)}>Modifier</button>}
                    {canDelete && <button className="btn btn-danger btn-sm" onClick={() => remove(b)}>Supprimer</button>}
                  </footer>
                </article>
              );
            })}
          </div>
        )}

      {form && (
        <FormModal
          title={form.id ? 'Modifier le bâtiment' : 'Nouveau bâtiment'}
          fields={FIELDS}
          initial={{ type: 'dortoir', ...form }}
          onSubmit={save}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}

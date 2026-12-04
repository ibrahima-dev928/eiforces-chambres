import { useState } from 'react';
import { api } from '../api.js';
import { attachPhoto } from '../photos.js';
import { useScope } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import PhotoPair from '../components/PhotoPair.jsx';
import { STATUT_RENOVATION, clean, fmtDate, label } from '../constants.js';

function MiniPhotos({ r }) {
  const un = (src, titre) => (
    <span className="mini">
      {src
        ? <a href={src} target="_blank" rel="noreferrer" title={`Photo ${titre.toLowerCase()} les travaux`}><img className="thumb" src={src} alt={`Photo ${titre.toLowerCase()} les travaux`} /></a>
        : <span className="thumb-vide" title={`Pas de photo ${titre.toLowerCase()}`} />}
      {titre}
    </span>
  );
  return <div className="mini-photos">{un(r.photo_avant, 'Avant')}{un(r.photo_apres, 'Après')}</div>;
}

export default function Renovations() {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.get('/renovations'), api.get('/chambres')]));
  const [statut, setStatut] = useState('');
  const [modal, setModal] = useState(null); // { type: 'nouvelle' | 'photos' | 'terminer', r? }
  const toast = useToast();
  const scope = useScope();

  const chambres = (data?.[1] ?? []).filter((c) => !scope || c.batiment_id === scope);
  const mesIds = new Set(chambres.map((c) => c.id));
  const renovations = (data?.[0] ?? []).filter((r) => !scope || mesIds.has(r.chambre_id));
  const rows = renovations.filter((r) => !statut || r.statut === statut);

  const champsNouvelle = [
    { name: 'chambre_id', label: 'Chambre', type: 'select', required: true, wide: true, placeholder: 'Choisir une chambre…', options: chambres.map((c) => [c.id, `${c.batiments?.nom ?? ''} — ${c.numero}`]) },
    { name: 'description', label: 'Travaux à réaliser', type: 'textarea', required: true, wide: true },
    { name: 'date_debut', label: 'Date de début', type: 'date', required: true },
    { name: 'date_fin', label: 'Fin prévue', type: 'date' },
    { name: 'statut', label: 'Statut', type: 'select', options: STATUT_RENOVATION },
    { name: 'cout', label: 'Coût estimé (FCFA)', type: 'number' },
    { name: 'photo_avant', label: 'Photo avant les travaux (facultative - sur téléphone : prendre une photo)', type: 'file' }
  ];

  async function creer(v) {
    const body = clean({
      chambre_id: v.chambre_id, description: v.description, date_debut: v.date_debut, date_fin: v.date_fin,
      statut: v.statut || 'planifiee', cout: v.cout === '' || v.cout == null ? '' : Number(v.cout)
    });
    const saved = await api.post('/renovations', body);
    try {
      await attachPhoto('renovation', saved.id, v.photo_avant, `/renovations/${saved.id}`, 'photo_avant', 'patch');
      toast('Rénovation enregistrée');
    } catch (e) {
      toast(`Rénovation enregistrée, mais la photo n'a pas été envoyée : ${e.message}`, 'bad');
    }
    setModal(null);
    reload();
  }

  async function ajouterPhotos(v) {
    const r = modal.r;
    if (!v.photo_avant && !v.photo_apres) throw new Error('Choisissez au moins une photo à envoyer.');
    const erreurs = [];
    for (const [champ, nom] of [['photo_avant', 'avant'], ['photo_apres', 'après']]) {
      try {
        await attachPhoto('renovation', r.id, v[champ], `/renovations/${r.id}`, champ, 'patch');
      } catch (e) {
        erreurs.push(`photo ${nom} : ${e.message}`);
      }
    }
    if (erreurs.length) throw new Error(`Envoi incomplet - ${erreurs.join(' ; ')}`);
    toast('Photos enregistrées');
    setModal(null);
    reload();
  }

  async function terminer(v) {
    const r = modal.r;
    await api.patch(`/renovations/${r.id}`, { statut: 'terminee', date_fin: new Date().toISOString().slice(0, 10) });
    try {
      await attachPhoto('renovation', r.id, v.photo_apres, `/renovations/${r.id}`, 'photo_apres', 'patch');
      toast('Rénovation terminée - la chambre est de nouveau disponible');
    } catch (e) {
      toast(`Rénovation terminée, mais la photo après n'a pas été envoyée : ${e.message}`, 'bad');
    }
    setModal(null);
    reload();
  }

  const colonnes = [
    { label: 'Chambre', render: (r) => <><strong>{r.chambres?.numero ?? '—'}</strong><span className="cell-sub">{r.chambres?.batiments?.nom}</span></> },
    { label: 'Travaux', render: (r) => r.description },
    { label: 'Période', render: (r) => `${fmtDate(r.date_debut)} → ${fmtDate(r.date_fin)}` },
    { label: 'Coût', render: (r) => (r.cout != null ? `${Number(r.cout).toLocaleString('fr-FR')} FCFA` : '—') },
    { label: 'Photos', render: (r) => <MiniPhotos r={r} /> },
    { label: 'Statut', render: (r) => <Badge value={r.statut} text={label(STATUT_RENOVATION, r.statut)} /> },
    {
      label: 'Actions',
      render: (r) => (
        <div className="row-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'photos', r })}>Photos</button>
          {r.statut !== 'terminee' && <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'terminer', r })}>Marquer terminée</button>}
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader title="Rénovations" subtitle="Suivi des travaux, avec les photos avant et après">
        <button className="btn btn-primary" onClick={() => setModal({ type: 'nouvelle' })} disabled={!chambres.length}>Nouvelle rénovation</button>
      </PageHeader>

      <div className="filters">
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUT_RENOVATION.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={colonnes} rows={rows} empty="Aucune rénovation enregistrée." />}

      {modal?.type === 'nouvelle' && (
        <FormModal title="Nouvelle rénovation" fields={champsNouvelle} initial={{ statut: 'en_cours' }} onSubmit={creer} onClose={() => setModal(null)} />
      )}

      {modal?.type === 'photos' && (
        <FormModal
          title={`Photos - chambre ${modal.r.chambres?.numero ?? ''}`}
          intro={<PhotoPair avant={modal.r.photo_avant} apres={modal.r.photo_apres} large />}
          fields={[
            { name: 'photo_avant', label: modal.r.photo_avant ? 'Remplacer la photo avant' : 'Ajouter la photo avant', type: 'file' },
            { name: 'photo_apres', label: modal.r.photo_apres ? 'Remplacer la photo après' : 'Ajouter la photo après', type: 'file' }
          ]}
          submitLabel="Enregistrer les photos"
          onSubmit={ajouterPhotos}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'terminer' && (
        <FormModal
          title={`Terminer la rénovation - chambre ${modal.r.chambres?.numero ?? ''}`}
          intro={<PhotoPair avant={modal.r.photo_avant} apres={modal.r.photo_apres} />}
          fields={[{ name: 'photo_apres', label: 'Photo après les travaux (facultative - sur téléphone : prendre une photo)', type: 'file' }]}
          submitLabel="Marquer comme terminée"
          onSubmit={terminer}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
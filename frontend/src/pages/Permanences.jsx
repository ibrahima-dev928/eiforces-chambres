import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { fmtDate } from '../constants.js';

const DUREES = [['1', '1 jour'], ['3', '3 jours'], ['7', '1 semaine (7 jours)'], ['14', '2 semaines (14 jours)'], ['30', '1 mois (30 jours)']];
const STATUTS = [['', 'Toutes'], ['en_cours', 'En cours'], ['a_venir', 'À venir'], ['terminee', 'Terminées']];

const aujourdhui = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Douala' });
const ajouterJours = (date, n) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function StatutBadge({ statut }) {
  if (statut === 'en_cours') return <Badge value="actif" text="En cours" />;
  if (statut === 'a_venir') return <Badge value="planifiee" text="À venir" />;
  return <Badge value="terminee" text="Terminée" />;
}

export default function Permanences() {
  const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const toast = useToast();
  const [statut, setStatut] = useState('');
  const [modal, setModal] = useState(null); // null | {} (création) | permanence (modification)

  const { data, loading, error, reload } = useLoad(() =>
    Promise.all([
      api.get('/permanences'),
      api.get('/permanences/releves'),
      api.get('/batiments'),
      isSuper ? api.get('/auth/users') : Promise.resolve([])
    ])
  );

  const permanences = (data?.[0] ?? []).filter((p) => !statut || p.statut === statut);
  const releves = data?.[1] ?? [];
  const batiments = data?.[2] ?? [];
  const gerants = (data?.[3] ?? []).filter((u) => u.role === 'gestionnaire' && u.actif);

  const fields = [
    { name: 'utilisateur_id', label: 'Gérant', type: 'select', required: true, wide: true, placeholder: 'Choisir un gérant…', options: gerants.map((u) => [u.id, `${u.nom} (${u.email})`]) },
    { name: 'batiment_id', label: 'Bâtiment', type: 'select', required: true, wide: true, placeholder: 'Choisir un bâtiment…', options: batiments.map((b) => [b.id, b.nom]) },
    { name: 'date_debut', label: 'Premier jour', type: 'date', required: true },
    { name: 'duree', label: 'Durée', type: 'select', placeholder: '— ou choisir une date de fin —', options: DUREES },
    { name: 'date_fin', label: 'Dernier jour (si pas de durée)', type: 'date' },
    { name: 'note', label: 'Consignes pour le gérant (facultatif)', type: 'textarea', wide: true }
  ];

  async function save(v) {
    const fin = v.duree ? ajouterJours(v.date_debut, Number(v.duree) - 1) : v.date_fin;
    if (!fin) throw new Error('Choisissez une durée ou un dernier jour.');
    const body = { utilisateur_id: v.utilisateur_id, batiment_id: v.batiment_id, date_debut: v.date_debut, date_fin: fin, note: v.note || null };
    if (modal.id) await api.patch(`/permanences/${modal.id}`, body);
    else await api.post('/permanences', body);
    toast(modal.id ? 'Permanence modifiée' : 'Permanence programmée');
    setModal(null);
    reload();
  }

  async function remove(p) {
    if (!window.confirm(`Supprimer la permanence de ${p.gerant_nom} (${p.batiment_nom}) ?`)) return;
    try {
      await api.del(`/permanences/${p.id}`);
      toast('Permanence supprimée');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function marquerLue(r) {
    try {
      await api.patch(`/permanences/releves/${r.id}/lu`);
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const colonnes = [
    { label: 'Gérant', render: (p) => <><strong>{p.gerant_nom}</strong><span className="cell-sub">{p.gerant_email}</span></> },
    { label: 'Bâtiment', render: (p) => p.batiment_nom },
    { label: 'Période', render: (p) => `${fmtDate(p.date_debut)} → ${fmtDate(p.date_fin)}` },
    { label: 'Statut', render: (p) => <StatutBadge statut={p.statut} /> },
    {
      label: 'Relève',
      render: (p) => (p.statut === 'a_venir' ? '—' : p.releve_id ? <Badge value="ok" text="Envoyée" /> : <Badge value="suspendu" text="Non envoyée" />)
    },
    ...(isSuper ? [{
      label: 'Actions',
      render: (p) => (
        <div className="row-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setModal(p)}>Modifier</button>
          <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Supprimer</button>
        </div>
      )
    }] : [])
  ];

  return (
    <>
      <PageHeader title="Permanences" subtitle="Qui gère quel bâtiment, et pendant combien de temps">
        {isSuper && (
          <button className="btn btn-primary" onClick={() => setModal({ date_debut: aujourdhui() })} disabled={!gerants.length || !batiments.length}>
            Programmer une permanence
          </button>
        )}
      </PageHeader>

      {isSuper && data && !gerants.length && (
        <div className="notice notice-info">Aucun gérant n'existe encore : créez d'abord un compte « Gérant de bâtiment » dans la page Utilisateurs.</div>
      )}

      <div className="filters">
        <select value={statut} onChange={(e) => setStatut(e.target.value)} aria-label="Filtrer par statut">
          {STATUTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <DataTable columns={colonnes} rows={permanences} empty="Aucune permanence pour ce filtre." />

          <h2 className="section-title">Relèves reçues <span>{releves.filter((r) => !r.lu_par_admin).length} non lue(s)</span></h2>
          <DataTable
            rows={releves}
            empty="Aucune relève reçue pour le moment."
            columns={[
              { label: 'Reçue le', render: (r) => fmtDate(r.created_at) },
              { label: 'Gérant', render: (r) => <><strong>{r.gerant_nom}</strong><span className="cell-sub">{r.batiment_nom}</span></> },
              { label: 'Permanence', render: (r) => `${fmtDate(r.date_debut)} → ${fmtDate(r.date_fin)}` },
              { label: 'Compte rendu', render: (r) => <>{r.resume}{r.problemes && <span className="cell-sub">Problèmes : {r.problemes}</span>}</> },
              { label: 'Statut', render: (r) => (r.lu_par_admin ? <Badge value="terminee" text="Lue" /> : <Badge value="suspendu" text="Non lue" />) },
              { label: 'Actions', render: (r) => (!r.lu_par_admin ? <button className="btn btn-ghost btn-sm" onClick={() => marquerLue(r)}>Marquer comme lue</button> : null) }
            ]}
          />
        </>
      )}

      {modal && (
        <FormModal
          title={modal.id ? 'Modifier la permanence' : 'Programmer une permanence'}
          fields={fields}
          initial={modal}
          submitLabel={modal.id ? 'Enregistrer' : 'Programmer'}
          onSubmit={save}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

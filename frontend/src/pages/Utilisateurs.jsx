import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { ROLE_LABEL, fmtDate } from '../constants.js';

export default function Utilisateurs() {
  const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const { data, loading, error, reload } = useLoad(() =>
    isSuper ? Promise.all([api.get('/auth/users'), api.get('/permanences')]) : Promise.resolve([[], []])
  );
  const [modal, setModal] = useState(null); // { type: 'create' | 'password', user? }
  const toast = useToast();

  if (!isSuper) return <ErrorBox message="Cette page est réservée au super administrateur." />;

  const comptes = data?.[0] ?? [];
  const enCours = (data?.[1] ?? []).filter((p) => p.statut === 'en_cours');

  const createFields = [
    { name: 'nom', label: 'Nom complet', required: true, wide: true },
    { name: 'email', label: 'Adresse e-mail (identifiant)', type: 'email', required: true, wide: true },
    { name: 'role', label: 'Rôle', type: 'select', required: true, wide: true, options: [['gestionnaire', 'Gérant de bâtiment (permanences)'], ['admin', 'Administrateur'], ['super_admin', 'Super administrateur']] },
    { name: 'password', label: 'Mot de passe (8 caractères min.)', type: 'text', required: true, wide: true }
  ];

  async function create(v) {
    await api.post('/auth/register', { nom: v.nom.trim(), email: v.email.trim(), password: v.password, role: v.role });
    toast(v.role === 'gestionnaire'
      ? 'Compte créé. Programmez maintenant sa permanence dans la page Permanences.'
      : 'Compte créé — transmettez l\'e-mail et le mot de passe à la personne.');
    setModal(null);
    reload();
  }

  async function changerMotDePasse(v) {
    await api.patch(`/auth/users/${modal.user.id}`, { password: v.password });
    toast('Mot de passe modifié');
    setModal(null);
  }

  async function toggle(u) {
    const action = u.actif ? 'désactiver' : 'réactiver';
    if (!window.confirm(`Voulez-vous ${action} le compte de ${u.nom} ?`)) return;
    try {
      await api.patch(`/auth/users/${u.id}`, { actif: !u.actif });
      toast(u.actif ? 'Compte désactivé' : 'Compte réactivé');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const permanenceDe = (u) => {
    if (u.role !== 'gestionnaire') return 'Tous les bâtiments';
    const p = enCours.find((x) => x.utilisateur_id === u.id);
    return p
      ? <><strong>{p.batiment_nom}</strong><span className="cell-sub">jusqu'au {fmtDate(p.date_fin)}</span></>
      : <Badge value="suspendu" text="Aucune permanence en cours" />;
  };

  const columns = [
    { label: 'Nom', render: (u) => <><strong>{u.nom}</strong><span className="cell-sub">{u.email}</span></> },
    { label: 'Rôle', render: (u) => ROLE_LABEL[u.role] ?? u.role },
    { label: 'Permanence actuelle', render: permanenceDe },
    { label: 'Statut', render: (u) => (u.actif ? <Badge value="ok" text="Actif" /> : <Badge value="neutral" text="Désactivé" />) },
    {
      label: 'Actions',
      render: (u) => (
        <div className="row-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'password', user: u })}>Mot de passe</button>
          {u.id !== user.id && (
            <button className={`btn btn-sm ${u.actif ? 'btn-danger' : 'btn-ghost'}`} onClick={() => toggle(u)}>
              {u.actif ? 'Désactiver' : 'Réactiver'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Comptes administrateurs et gérants de bâtiment">
        <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>Nouveau compte</button>
      </PageHeader>

      <div className="notice notice-info">
        Un gérant ne choisit pas son bâtiment : c'est la page <strong>Permanences</strong> qui lui donne un bâtiment pour une période précise.
      </div>

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={comptes} empty="Aucun compte." />}

      {modal?.type === 'create' && (
        <FormModal title="Nouveau compte" fields={createFields} initial={{ role: 'gestionnaire' }} submitLabel="Créer le compte" onSubmit={create} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'password' && (
        <FormModal
          title={`Nouveau mot de passe — ${modal.user.nom}`}
          fields={[{ name: 'password', label: 'Nouveau mot de passe (8 caractères min.)', type: 'text', required: true, wide: true }]}
          submitLabel="Changer le mot de passe"
          onSubmit={changerMotDePasse}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

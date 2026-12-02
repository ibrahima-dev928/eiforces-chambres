import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLoad, PageHeader, Loading, ErrorBox, DataTable, Badge, FormModal, useToast } from '../components/ui.jsx';
import { ROLE_LABEL } from '../constants.js';

export default function Utilisateurs() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useLoad(() =>
    user?.role === 'super_admin' ? Promise.all([api.get('/auth/users'), api.get('/batiments')]) : Promise.resolve([[], []])
  );
  const [modal, setModal] = useState(null); // { type: 'create' | 'edit' | 'password', user? }
  const toast = useToast();

  if (user?.role !== 'super_admin') {
    return <ErrorBox message="Cette page est réservée au super administrateur." />;
  }

  const comptes = data?.[0] ?? [];
  const batiments = data?.[1] ?? [];
  const batOptions = batiments.map((b) => [b.id, b.nom]);

  const createFields = [
    { name: 'nom', label: 'Nom complet', required: true, wide: true },
    { name: 'email', label: 'Adresse e-mail (identifiant)', type: 'email', required: true, wide: true },
    { name: 'role', label: 'Rôle', type: 'select', required: true, options: [['gestionnaire', 'Gérant de bâtiment'], ['admin', 'Administrateur'], ['super_admin', 'Super administrateur']] },
    { name: 'batiment_id', label: 'Bâtiment géré (gérants)', type: 'select', placeholder: 'Choisir…', options: batOptions },
    { name: 'password', label: 'Mot de passe (8 caractères min.)', type: 'text', required: true, wide: true }
  ];

  async function create(v) {
    if (v.role === 'gestionnaire' && !v.batiment_id) throw new Error('Choisissez le bâtiment que ce gérant va gérer.');
    await api.post('/auth/register', {
      nom: v.nom.trim(), email: v.email.trim(), password: v.password, role: v.role,
      batiment_id: v.role === 'gestionnaire' ? v.batiment_id : null
    });
    toast('Compte créé — transmettez l\'e-mail et le mot de passe à la personne.');
    setModal(null);
    reload();
  }

  async function update(body, message) {
    await api.patch(`/auth/users/${modal.user.id}`, body);
    toast(message);
    setModal(null);
    reload();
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

  const columns = [
    { label: 'Nom', render: (u) => <><strong>{u.nom}</strong><span className="cell-sub">{u.email}</span></> },
    { label: 'Rôle', render: (u) => ROLE_LABEL[u.role] ?? u.role },
    { label: 'Bâtiment', render: (u) => u.batiments?.nom ?? (u.role === 'gestionnaire' ? <Badge value="warn" text="Aucun" /> : 'Tous') },
    { label: 'Statut', render: (u) => (u.actif ? <Badge value="ok" text="Actif" /> : <Badge value="neutral" text="Désactivé" />) },
    {
      label: 'Actions',
      render: (u) => (
        <div className="row-actions">
          {u.role === 'gestionnaire' && <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', user: u })}>Modifier</button>}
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

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> :
        <DataTable columns={columns} rows={comptes} empty="Aucun compte." />}

      {modal?.type === 'create' && (
        <FormModal title="Nouveau compte" fields={createFields} initial={{ role: 'gestionnaire' }} submitLabel="Créer le compte" onSubmit={create} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'edit' && (
        <FormModal
          title={`Modifier ${modal.user.nom}`}
          fields={[
            { name: 'nom', label: 'Nom complet', required: true, wide: true },
            { name: 'batiment_id', label: 'Bâtiment géré', type: 'select', required: true, wide: true, placeholder: 'Choisir…', options: batOptions }
          ]}
          initial={{ nom: modal.user.nom, batiment_id: modal.user.batiment_id }}
          onSubmit={(v) => update({ nom: v.nom.trim(), batiment_id: v.batiment_id }, 'Compte modifié')}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'password' && (
        <FormModal
          title={`Nouveau mot de passe — ${modal.user.nom}`}
          fields={[{ name: 'password', label: 'Nouveau mot de passe (8 caractères min.)', type: 'text', required: true, wide: true }]}
          submitLabel="Changer le mot de passe"
          onSubmit={(v) => update({ password: v.password }, 'Mot de passe modifié')}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

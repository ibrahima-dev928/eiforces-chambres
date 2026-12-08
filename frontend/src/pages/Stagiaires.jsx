import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad, PageHeader, Loading, ErrorBox, Badge, Empty, FormModal, DataTable, useToast, useSearch } from '../components/ui.jsx';
import { SEXE, STATUT_STAGIAIRE, fmtDate, label } from '../constants.js';

export default function Stagiaires() {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [nationalite, setNationalite] = useState('');
  const [statut, setStatut] = useState('');

  const { data, loading, error, reload } = useLoad(
    () => api.get('/stagiaires', { q: search, nationalite, statut }),
    [search, nationalite, statut]
  );

  const { data: natData } = useLoad(() => api.get('/stagiaires/nationalites'), []);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const stagiaires = data || [];
  const nationalites = natData?.nationalites || [];

  const OBLIGATOIRES = ['matricule', 'nom', 'prenom'];

  async function handleSubmit(values) {
    try {
      if (editing) {
        await api.put(`/stagiaires/${editing.id}`, values);
        toast('Stagiaire modifié');
      } else {
        await api.post('/stagiaires', values);
        toast('Stagiaire créé');
      }
      setShowForm(false);
      setEditing(null);
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function handleDelete(s) {
    if (!confirm(`Supprimer ${s.prenom} ${s.nom} ?`)) return;
    try {
      await api.delete(`/stagiaires/${s.id}`);
      toast('Stagiaire supprimé');
      reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const champsFormulaire = [
    { name: 'matricule', label: 'Matricule', required: true, placeholder: 'Ex : 692401236' },
    { name: 'nom', label: 'Nom', required: true },
    { name: 'prenom', label: 'Prénom', required: true },
    { name: 'grade', label: 'Grade', placeholder: 'Ex : Capitaine, Lieutenant, Commandant…' }, // ✅ NOUVEAU
    { name: 'date_naissance', label: 'Date de naissance', type: 'date' },
    { name: 'sexe', label: 'Sexe', type: 'select', options: SEXE },
    { name: 'nationalite', label: 'Nationalité', placeholder: 'Ex : Camerounaise' },
    { name: 'telephone', label: 'Téléphone' },
    { name: 'email', label: 'E-mail', type: 'email' },
    { name: 'promotion', label: 'Promotion', placeholder: 'Ex : 2026-2027' },
    { name: 'specialite', label: 'Spécialité' },
    { name: 'statut', label: 'Statut', type: 'select', options: STATUT_STAGIAIRE },
  ];

  return (
    <>
      <PageHeader
        title="Stagiaires"
        subtitle={`Annuaire, nationalités et historique des chambres — ${stagiaires.length} stagiaire(s)`}
        actions={
          <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); }}>
            + Nouveau stagiaire
          </button>
        }
      />

      {/* Filtres */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Nom, prénom, matricule, grade..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 2, padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          />
          <select
            value={nationalite}
            onChange={(e) => setNationalite(e.target.value)}
            style={{ flex: 1, padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          >
            <option value="">Toutes les nationalités</option>
            {nationalites.map((n) => (
              <option key={n.nationalite} value={n.nationalite}>
                {n.nationalite} ({n.total})
              </option>
            ))}
          </select>
          <select
            value={statut}
            onChange={(e) => setStatut(e.target.value)}
            style={{ flex: 1, padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          >
            <option value="">Tous les statuts</option>
            {STATUT_STAGIAIRE.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        rows={stagiaires}
        empty="Aucun stagiaire enregistré."
        columns={[
          {
            label: 'Stagiaire',
            render: (s) => (
              <Link to={`/stagiaires/${s.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    {s.grade && (
                      <span style={{ color: '#b8860b', fontWeight: 700, fontSize: '0.75rem', marginRight: '0.4rem' }}>
                        {s.grade}
                      </span>
                    )}
                    <strong>{s.prenom} {s.nom}</strong>
                  </div>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                  {s.matricule}
                </div>
              </Link>
            ),
          },
          { label: 'Nationalité', render: (s) => s.nationalite || '—' },
          { label: 'Promotion', render: (s) => s.promotion || '—' },
          {
            label: 'Logement actuel',
            render: (s) => s.logement_actuel
              ? <span>{s.logement_actuel.batiment_nom} — Ch. {s.logement_actuel.chambre_numero}</span>
              : <span className="muted">Non logé</span>,
          },
          {
            label: 'Statut',
            render: (s) => <Badge value={s.statut} text={label(STATUT_STAGIAIRE, s.statut)} />,
          },
          {
            label: 'Actions',
            render: (s) => (
              <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                <Link to={`/stagiaires/${s.id}`} className="btn btn-ghost btn-sm">Fiche</Link>
                <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(s); setShowForm(true); }}>
                  Modifier
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(s)}>
                  Suppr.
                </button>
              </div>
            ),
          },
        ]}
      />

      {showForm && (
        <FormModal
          title={editing ? `Modifier ${editing.prenom} ${editing.nom}` : 'Nouveau stagiaire'}
          fields={champsFormulaire}
          initial={editing || {}}
          submitLabel={editing ? 'Enregistrer' : 'Créer'}
          onSubmit={handleSubmit}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </>
  );
}
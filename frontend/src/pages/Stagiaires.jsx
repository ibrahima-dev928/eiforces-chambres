import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { PageHeader, Loading, ErrorBox, Badge, Empty, FormModal, DataTable, useToast } from '../components/ui.jsx';
import { SEXE, STATUT_STAGIAIRE, label } from '../constants.js';

export default function Stagiaires() {
  const toast = useToast();
  const [stagiaires, setStagiaires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filtreStage, setFiltreStage] = useState('');
  const [filtreNationalite, setFiltreNationalite] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('');

  // Debounce recherche
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Charger les stagiaires
  async function load() {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (debouncedSearch) params.q = debouncedSearch;
      if (filtreStage) params.stage = filtreStage;
      if (filtreNationalite) params.nationalite = filtreNationalite;
      if (filtreStatut) params.statut = filtreStatut;
      const data = await api.get('/stagiaires', params);
      setStagiaires(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [debouncedSearch, filtreStage, filtreNationalite, filtreStatut]);

  // Options dynamiques
  const stagesUniques = [...new Set(stagiaires.map((s) => s.stage).filter(Boolean))].sort();
  const nationalitesUniques = [...new Set(stagiaires.map((s) => s.nationalite).filter(Boolean))].sort();

  // ✅ Auto-génération du matricule à partir du stage
  const genererMatricule = (stage) => {
    if (!stage) return '';
    const clean = stage.replace(/\s+/g, '').toUpperCase();
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `${clean}-${random}`;
  };

  async function enregistrer(values) {
    // Auto-générer le matricule si absent
    const payload = { ...values };
    if (!payload.matricule) {
      payload.matricule = genererMatricule(payload.stage || payload.promotion);
    }

    try {
      if (editing) {
        await api.put(`/stagiaires/${editing.id}`, payload);
        toast('Stagiaire modifié');
      } else {
        await api.post('/stagiaires', payload);
        toast('Stagiaire créé');
      }
      setShowForm(false);
      setEditing(null);
      load();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function supprimer(s) {
    if (!confirm(`Supprimer ${s.nom} ${s.prenom} ?`)) return;
    try {
      await api.del(`/stagiaires/${s.id}`);
      toast('Stagiaire supprimé');
      load();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  const champsFormulaire = [
    {
      name: 'stage',
      label: 'Stage / Promotion',
      required: true,
      placeholder: 'Ex : BESS 13, FUPC 14…',
    },
    { name: 'nom', label: 'Nom', required: true },
    { name: 'prenom', label: 'Prénom', required: true },
    { name: 'grade', label: 'Grade', placeholder: 'Ex : Capitaine, Lieutenant…' },
    { name: 'date_naissance', label: 'Date de naissance', type: 'date' },
    { name: 'sexe', label: 'Sexe', type: 'select', options: SEXE },
    { name: 'nationalite', label: 'Nationalité', placeholder: 'Ex : Camerounaise' },
    { name: 'telephone', label: 'Téléphone' },
    { name: 'email', label: 'E-mail', type: 'email' },
    { name: 'promotion', label: 'Promotion (année)', placeholder: 'Ex : 2026-2027' },
    { name: 'specialite', label: 'Spécialité / Corps', placeholder: 'Ex : GN, PN, SN…' },
    { name: 'statut', label: 'Statut', type: 'select', options: STATUT_STAGIAIRE },
  ];

  return (
    <>
      <PageHeader
        title="Stagiaires"
        subtitle={`Annuaire, nationalités et historique des chambres — ${stagiaires.length} stagiaire(s)`}
      />

      <div style={{ marginBottom: '1rem' }}>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          style={{
            padding: '0.6rem 1.2rem',
            background: '#1f3a4d',
            color: 'white',
            border: 'none',
            borderRadius: '0.4rem',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          + Nouveau stagiaire
        </button>
      </div>

      {/* Filtres */}
      <div className="card" style={{ marginBottom: '1rem', padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Nom, prénom, matricule, grade…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 2, minWidth: '200px', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          />
          <select
            value={filtreStage}
            onChange={(e) => setFiltreStage(e.target.value)}
            style={{ flex: 1, minWidth: '150px', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          >
            <option value="">Tous les stages</option>
            {stagesUniques.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select
            value={filtreNationalite}
            onChange={(e) => setFiltreNationalite(e.target.value)}
            style={{ flex: 1, minWidth: '150px', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          >
            <option value="">Toutes les nationalités</option>
            {nationalitesUniques.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <select
            value={filtreStatut}
            onChange={(e) => setFiltreStatut(e.target.value)}
            style={{ flex: 1, minWidth: '150px', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
          >
            <option value="">Tous les statuts</option>
            {Array.isArray(STATUT_STAGIAIRE) && STATUT_STAGIAIRE.map((s) => (
              <option key={s.value || s} value={s.value || s}>{s.label || s}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : stagiaires.length === 0 ? (
        <Empty>Aucun stagiaire ne correspond à votre recherche.</Empty>
      ) : (
        <DataTable
          rows={stagiaires}
          empty="Aucun stagiaire."
          columns={[
            {
              label: 'Stagiaire',
              render: (s) => (
                <Link to={`/stagiaires/${s.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div>
                    {s.grade && (
                      <span style={{ color: '#b8860b', fontWeight: 700, fontSize: '0.75rem', marginRight: '0.4rem' }}>
                        {s.grade}
                      </span>
                    )}
                    <strong>{s.nom} {s.prenom}</strong>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                    {s.stage || s.matricule || '—'}
                  </div>
                </Link>
              ),
            },
            { label: 'Nationalité', render: (s) => s.nationalite || '—' },
            { label: 'Promotion', render: (s) => s.promotion || '—' },
            {
              label: 'Logement actuel',
              render: (s) => s.logement_actuel
                ? `${s.logement_actuel.batiment_nom} — Ch. ${s.logement_actuel.chambre_numero}`
                : 'Non logé',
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
                  <button className="btn btn-ghost btn-sm" onClick={() => supprimer(s)}>Suppr.</button>
                </div>
              ),
            },
          ]}
        />
      )}

      {showForm && (
        <FormModal
          title={editing ? `Modifier ${editing.nom} ${editing.prenom}` : 'Nouveau stagiaire'}
          fields={champsFormulaire}
          initial={editing || {}}
          submitLabel={editing ? 'Enregistrer' : 'Créer'}
          onSubmit={enregistrer}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </>
  );
}
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { PageHeader, Loading, ErrorBox, Badge, Empty, FormModal, DataTable, useToast } from '../components/ui.jsx';
import { ETATS_CHAMBRE, TYPE_CHAMBRE, label } from '../constants.js';

// Convertit n'importe quel format de liste en [[valeur, libellé], ...]
const toOptions = (list) => {
  if (!list) return [];
  if (!Array.isArray(list)) return Object.entries(list);
  return list.map((o) => {
    if (Array.isArray(o)) return o;
    if (typeof o === 'object') return [o.value, o.label];
    return [o, o];
  });
};

const champStyle = {
  padding: '0.6rem',
  border: '1px solid #cbd5e1',
  borderRadius: '0.4rem',
};

export default function Chambres() {
  const toast = useToast();
  const [chambres, setChambres] = useState([]);
  const [batiments, setBatiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [filtreBatiment, setFiltreBatiment] = useState('');
  const [filtreEtat, setFiltreEtat] = useState('');

  async function load() {
    try {
      setLoading(true);
      setError('');
      const [chs, bats] = await Promise.all([
        api.get('/chambres'),
        api.get('/batiments'),
      ]);
      setChambres(Array.isArray(chs) ? chs : []);
      setBatiments(Array.isArray(bats) ? bats : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const fermerForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  async function enregistrer(values) {
    try {
      if (editing) {
        await api.put(`/chambres/${editing.id}`, values);
        toast('Chambre modifiée');
      } else {
        await api.post('/chambres', values);
        toast('Chambre créée');
      }
      fermerForm();
      load();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  async function supprimer(c) {
    if (!confirm(`Supprimer la chambre ${c.numero} ?`)) return;
    try {
      await api.del(`/chambres/${c.id}`);
      toast('Chambre supprimée');
      load();
    } catch (e) {
      toast(e.message, 'bad');
    }
  }

  // Filtrage local
  const filtrees = chambres.filter((c) => {
    if (search && !String(c.numero ?? '').toLowerCase().includes(search.toLowerCase())) return false;
    if (filtreBatiment && String(c.batiment_id) !== String(filtreBatiment)) return false;
    if (filtreEtat && c.etat !== filtreEtat) return false;
    return true;
  });

  // Stats par bâtiment
  const statsParBatiment = {};
  filtrees.forEach((c) => {
    const nom = c.batiment_nom || c.batiments?.nom || '—';
    if (!statsParBatiment[nom]) {
      statsParBatiment[nom] = { total: 0, occupees: 0, disponibles: 0 };
    }
    statsParBatiment[nom].total += 1;
    if (c.etat === 'occupee') statsParBatiment[nom].occupees += 1;
    if (c.etat === 'disponible') statsParBatiment[nom].disponibles += 1;
  });

  return (
    <>
      <PageHeader
        title="Chambres"
        subtitle={`${filtrees.length} chambre(s) affichée(s)`}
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
          + Nouvelle chambre
        </button>
      </div>

      {Object.keys(statsParBatiment).length > 0 && (
        <div className="stats" style={{ marginBottom: '1rem' }}>
          {Object.entries(statsParBatiment).map(([nom, s]) => (
            <div className="stat" key={nom}>
              <span>{nom}</span>
              <strong>{s.total} chambre{s.total > 1 ? 's' : ''}</strong>
              <small>
                {s.occupees} occupée{s.occupees > 1 ? 's' : ''} · {s.disponibles} disponible{s.disponibles > 1 ? 's' : ''}
              </small>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem', padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Rechercher un numéro…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...champStyle, flex: 2, minWidth: '200px' }}
          />
          <select
            value={filtreBatiment}
            onChange={(e) => setFiltreBatiment(e.target.value)}
            style={{ ...champStyle, flex: 1, minWidth: '150px' }}
          >
            <option value="">Tous les bâtiments</option>
            {batiments.map((b) => (
              <option key={b.id} value={b.id}>{b.nom}</option>
            ))}
          </select>
          <select
            value={filtreEtat}
            onChange={(e) => setFiltreEtat(e.target.value)}
            style={{ ...champStyle, flex: 1, minWidth: '150px' }}
          >
            <option value="">Tous les états</option>
            {toOptions(ETATS_CHAMBRE).map(([value, text]) => (
              <option key={value} value={value}>{text}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : filtrees.length === 0 ? (
        <Empty>Aucune chambre trouvée.</Empty>
      ) : (
        <DataTable
          rows={filtrees}
          empty="Aucune chambre."
          columns={[
            {
              label: 'Chambre',
              render: (c) => (
                <Link
                  to={`/chambres/${c.id}`}
                  style={{ textDecoration: 'none', color: '#1e6091', fontWeight: 600 }}
                >
                  <div><strong>{c.numero}</strong></div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                    {c.batiment_nom || c.batiments?.nom || '—'}
                  </div>
                </Link>
              ),
            },
            {
              label: 'Photo',
              render: (c) => c.photo_url
                ? <img src={c.photo_url} alt={c.numero} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '0.25rem' }} />
                : '—',
            },
            { label: 'Étage', render: (c) => c.etage ?? 0 },
            { label: 'Type', render: (c) => label(TYPE_CHAMBRE, c.type) },
            { label: 'Lits', render: (c) => c.capacite_lits ?? c.capacite ?? '—' },
            { label: 'Confort', render: (c) => c.confort || '—' },
            {
              label: 'État',
              render: (c) => <Badge value={c.etat} text={label(ETATS_CHAMBRE, c.etat)} />,
            },
            {
              label: 'Actions',
              render: (c) => (
                <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                  <Link to={`/chambres/${c.id}`} className="btn btn-ghost btn-sm">Voir</Link>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(c); setShowForm(true); }}>
                    Modifier
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => supprimer(c)}>
                    Supprimer
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {showForm && (
        <FormModal
          title={editing ? `Modifier chambre ${editing.numero}` : 'Nouvelle chambre'}
          fields={[
            { name: 'batiment_id', label: 'Bâtiment', type: 'select', required: true,
              options: batiments.map((b) => [b.id, b.nom]) },
            { name: 'numero', label: 'Numéro', required: true },
            { name: 'etage', label: 'Étage', type: 'number' },
            { name: 'type', label: 'Type', type: 'select', options: toOptions(TYPE_CHAMBRE) },
            { name: 'capacite_lits', label: 'Nombre de lits', type: 'number' },
            { name: 'etat', label: 'État', type: 'select', options: toOptions(ETATS_CHAMBRE) },
          ]}
          initial={editing || {}}
          submitLabel={editing ? 'Enregistrer' : 'Créer'}
          onSubmit={enregistrer}
          onClose={fermerForm}
        />
      )}
    </>
  );
}
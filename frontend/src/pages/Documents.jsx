import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({ titre: '', description: '' });
  const [fichier, setFichier] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.get('/documents-app');
      setDocuments(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!fichier) return alert('Veuillez sélectionner un fichier');
    if (!form.titre) return alert('Veuillez saisir un titre');

    setUploading(true);
    const formData = new FormData();
    formData.append('titre', form.titre);
    formData.append('description', form.description);
    formData.append('fichier', fichier);

    try {
      await api.upload('/documents-app/upload', formData);
      alert('Document ajouté avec succès !');
      setShowForm(false);
      setForm({ titre: '', description: '' });
      setFichier(null);
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(d) {
    if (!confirm(`Supprimer "${d.titre}" ?`)) return;
    try {
      await api.del(`/documents-app/${d.id}`);
      load();
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: '#1f3a4d', margin: 0 }}>
            📁 Documents utiles
          </h1>
          <p style={{ color: '#64748b', margin: '0.5rem 0 0 0' }}>
            Règlements, états nominatifs et documents administratifs de l'EIFORCES.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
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
          {showForm ? 'Annuler' : '+ Ajouter un document'}
        </button>
      </div>

      {/* Formulaire d'upload */}
      {showForm && (
        <div className="card" style={{ padding: '1.2rem', marginBottom: '1.5rem', background: 'white', borderRadius: '0.6rem', border: '1px solid #e2e8f0' }}>
          <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#1f3a4d' }}>
            Nouveau document
          </h2>
          <form onSubmit={handleUpload} style={{ display: 'grid', gap: '0.8rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', fontWeight: 600 }}>
                Titre *
              </label>
              <input
                type="text"
                required
                value={form.titre}
                onChange={(e) => setForm({ ...form, titre: e.target.value })}
                placeholder="Ex : Règlement intérieur BESS 13"
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', fontWeight: 600 }}>
                Description
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Description du document (facultatif)"
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', fontWeight: 600 }}>
                Fichier (PDF, DOCX, JPG, PNG) *
              </label>
              <input
                type="file"
                required
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={(e) => setFichier(e.target.files[0])}
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '0.4rem' }}
              />
            </div>
            <button
              type="submit"
              disabled={uploading}
              style={{
                padding: '0.7rem 1.2rem',
                background: uploading ? '#94a3b8' : '#1f3a4d',
                color: 'white',
                border: 'none',
                borderRadius: '0.4rem',
                cursor: uploading ? 'not-allowed' : 'pointer',
                fontWeight: 600,
              }}
            >
              {uploading ? 'Upload en cours…' : 'Envoyer le document'}
            </button>
          </form>
        </div>
      )}

      {/* Liste des documents */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Chargement…</div>
      ) : error ? (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '0.4rem' }}>
          {error}
        </div>
      ) : documents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b', background: 'white', borderRadius: '0.6rem', border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: '2rem', margin: 0 }}>📭</p>
          <p>Aucun document pour le moment.</p>
          <button
            onClick={() => setShowForm(true)}
            style={{
              padding: '0.5rem 1rem',
              background: '#1f3a4d',
              color: 'white',
              border: 'none',
              borderRadius: '0.4rem',
              cursor: 'pointer',
            }}
          >
            + Ajouter le premier document
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {documents.map((d) => (
            <div
              key={d.id}
              style={{
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '0.6rem',
                padding: '1.2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              <div style={{ fontSize: '2rem' }}>📄</div>
              <h3 style={{ margin: 0, color: '#1f3a4d', fontSize: '1.05rem' }}>{d.titre}</h3>
              {d.description && (
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem', flex: 1 }}>{d.description}</p>
              )}
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                {d.fichier_nom} · {Math.round((d.fichier_taille || 0) / 1024)} Ko
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <a
                  href={d.fichier_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    background: '#1f3a4d',
                    color: 'white',
                    padding: '0.5rem 1rem',
                    borderRadius: '0.4rem',
                    textAlign: 'center',
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                  }}
                >
                  📄 Ouvrir
                </a>
                <button
                  onClick={() => handleDelete(d)}
                  style={{
                    background: '#dc2626',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.4rem',
                    padding: '0.5rem 0.8rem',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
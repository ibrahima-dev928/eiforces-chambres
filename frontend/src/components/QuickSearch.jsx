import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function QuickSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setError('');
      return;
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        // ✅ Utilise api.get qui gère le token ET les params
        const data = await api.get('/stagiaires/recherche-rapide', {
          q: query.trim(),
        });
        if (!cancelled) setResults(data.stagiaires || []);
      } catch (e) {
        if (!cancelled) {
          setError(e.message);
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="🔍 Rechercher un stagiaire (nom, matricule, grade, nationalité...)"
        style={{
          width: '100%',
          padding: '0.75rem 1rem',
          border: '1px solid #cbd5e1',
          borderRadius: '0.5rem',
          fontSize: '0.95rem',
        }}
      />

      {query.trim().length >= 2 && (
        <div
          style={{
            marginTop: '0.5rem',
            background: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '0.5rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            maxHeight: '400px',
            overflowY: 'auto',
          }}
        >
          {loading ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b' }}>
              Recherche…
            </div>
          ) : error ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#dc2626' }}>
              {error}
            </div>
          ) : results.length === 0 ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b' }}>
              Aucun résultat pour « {query} »
            </div>
          ) : (
            <>
              <div
                style={{
                  padding: '0.5rem 1rem',
                  background: '#f8fafc',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#475569',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                {results.length} résultat(s) — cliquez pour voir la fiche
              </div>
              {results.map((s) => (
                <div
                  key={s.id}
                  onClick={() => {
                    navigate(`/stagiaires/${s.id}`);
                    setQuery('');
                    setResults([]);
                  }}
                  style={{
                    display: 'flex',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid #f1f5f9',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: '#1f3a4d',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      flexShrink: 0,
                    }}
                  >
                    {(s.prenom?.[0] || '?').toUpperCase()}
                    {(s.nom?.[0] || '').toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      {s.grade && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: '#b8860b',
                            background: '#fff7e6',
                            padding: '0.15rem 0.4rem',
                            borderRadius: '0.25rem',
                          }}
                        >
                          {s.grade}
                        </span>
                      )}
                      <strong style={{ color: '#1f3a4d' }}>
                        {s.prenom} {s.nom}
                      </strong>
                    </div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: '#64748b',
                        marginTop: '0.25rem',
                        display: 'flex',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      {s.matricule && <span>Mat. {s.matricule}</span>}
                      {s.nationalite && <span>🌍 {s.nationalite}</span>}
                    </div>
                    <div style={{ marginTop: '0.4rem' }}>
                      {s.logement_actuel?.chambre_numero ? (
                        <span
                          style={{
                            background: '#1e6091',
                            color: 'white',
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '0.25rem',
                          }}
                        >
                          🛏️ {s.logement_actuel.batiment_nom} — Ch.{' '}
                          {s.logement_actuel.chambre_numero}
                        </span>
                      ) : (
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#64748b',
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '0.25rem',
                          }}
                        >
                          ⚠️ Non logé
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
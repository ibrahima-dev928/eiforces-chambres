import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../../services/api';

export default function QuickSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await API.get(
          `/stagiaires/recherche-rapide?q=${encodeURIComponent(query)}`
        );
        setResults(res.data.stagiaires || []);
        setShowResults(true);
      } catch (err) {
        console.error(err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          placeholder="🔍 Rechercher un stagiaire (nom, matricule, grade, nationalité...)"
          className="w-full border border-gray-300 rounded-lg px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-eiforces-blue"
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xl"
          >
            ×
          </button>
        )}
      </div>

      {showResults && (
        <div className="absolute z-50 mt-2 w-full bg-white rounded-lg shadow-2xl border border-gray-200 max-h-96 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-gray-500">Recherche...</div>
          ) : results.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              Aucun stagiaire trouvé pour « {query} »
            </div>
          ) : (
            <>
              <div className="px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-600 border-b">
                {results.length} résultat(s)
              </div>
              {results.map((s) => (
                <Link
                  key={s.id}
                  to={`/admin/stagiaires/${s.id}`}
                  onClick={() => setShowResults(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-eiforces-light border-b border-gray-100 last:border-0"
                >
                  <div className="w-10 h-10 rounded-full bg-eiforces-dark text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {s.grade
                      ? s.grade.substring(0, 2).toUpperCase()
                      : s.prenom?.substring(0, 1).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {s.grade && (
                        <span className="text-xs font-semibold text-eiforces-gold">
                          {s.grade}
                        </span>
                      )}
                      <span className="font-medium text-eiforces-dark truncate">
                        {s.prenom} {s.nom}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 flex flex-wrap gap-x-3 gap-y-1 mt-1">
                      {s.matricule && <span>Mat. {s.matricule}</span>}
                      {s.nationalite && <span>🌍 {s.nationalite}</span>}
                      {s.promotion && <span>Promo {s.promotion}</span>}
                    </div>

                    <div className="mt-2">
                      {s.chambre_numero ? (
                        <span className="inline-flex items-center gap-1 bg-eiforces-blue text-white text-xs px-2 py-1 rounded">
                          🛏️ {s.batiment_nom} — Ch. {s.chambre_numero}
                          {s.chambre_etage !== null && ` (étage ${s.chambre_etage})`}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded">
                          ⚠️ Non logé
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
              <Link
                to={`/admin/stagiaires?q=${encodeURIComponent(query)}`}
                onClick={() => setShowResults(false)}
                className="block px-4 py-3 text-center text-sm font-medium text-eiforces-blue hover:bg-eiforces-light border-t"
              >
                Voir tous les résultats →
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
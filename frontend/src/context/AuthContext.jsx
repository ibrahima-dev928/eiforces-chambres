import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/**
 * Bâtiment que l'utilisateur peut gérer :
 *  - admin / super_admin : null (aucune restriction)
 *  - gérant en permanence : l'identifiant de son bâtiment
 *  - gérant hors permanence : 'aucun' (rien n'est affiché ni modifiable)
 */
export function useScope() {
  const { user, permanence } = useAuth();
  if (user?.role !== 'gestionnaire') return null;
  return permanence?.active?.batiment_id ?? 'aucun';
}

function readUser() {
  try {
    return localStorage.getItem('eif_token') ? JSON.parse(localStorage.getItem('eif_user')) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [permanence, setPermanence] = useState(null); // { active, prochaine, a_relever } pour les gérants

  const logout = useCallback(() => {
    localStorage.removeItem('eif_token');
    localStorage.removeItem('eif_user');
    setUser(null);
    setPermanence(null);
  }, []);

  const refreshPermanence = useCallback(async () => {
    try {
      setPermanence(await api.get('/permanences/ma-permanence'));
    } catch {
      setPermanence({ active: null, prochaine: null, a_relever: null });
    }
  }, []);

  useEffect(() => {
    window.addEventListener('eif-logout', logout);
    return () => window.removeEventListener('eif-logout', logout);
  }, [logout]);

  useEffect(() => {
    if (user?.role === 'gestionnaire') refreshPermanence();
    else setPermanence(null);
  }, [user, refreshPermanence]);

  async function login(email, password) {
    const data = await api.post('/auth/login', { email, password });
    localStorage.setItem('eif_token', data.token);
    localStorage.setItem('eif_user', JSON.stringify(data.user));
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, permanence, refreshPermanence }}>
      {children}
    </AuthContext.Provider>
  );
}

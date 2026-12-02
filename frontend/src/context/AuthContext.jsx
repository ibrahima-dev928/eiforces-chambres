import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Identifiant du bâtiment géré par l'utilisateur connecté (null = accès à tous les bâtiments)
export function useScope() {
  const { user } = useAuth();
  return user?.role === 'gestionnaire' && user?.batiment_id ? user.batiment_id : null;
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

  const logout = useCallback(() => {
    localStorage.removeItem('eif_token');
    localStorage.removeItem('eif_user');
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('eif-logout', logout);
    return () => window.removeEventListener('eif-logout', logout);
  }, [logout]);

  async function login(email, password) {
    const data = await api.post('/auth/login', { email, password });
    localStorage.setItem('eif_token', data.token);
    localStorage.setItem('eif_user', JSON.stringify(data.user));
    setUser(data.user);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

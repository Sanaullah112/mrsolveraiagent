import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (getToken()) api('/auth/me').then(r => setUser(r.user)).catch(() => {}).finally(() => setReady(true));
    const out = () => setUser(null);
    window.addEventListener('ms-logout', out);
    return () => window.removeEventListener('ms-logout', out);
  }, []);

  async function login(email, password) {
    const r = await api('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('ms_token', r.token);
    setUser(r.user);
  }
  function updateSession(token, nextUser) {
    localStorage.setItem('ms_token', token);
    setUser(nextUser);
  }
  function logout() { localStorage.removeItem('ms_token'); setUser(null); }

  return <Ctx.Provider value={{ user, ready, login, logout, updateSession }}>{children}</Ctx.Provider>;
}

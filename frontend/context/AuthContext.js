'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, json, setToken } from '../lib/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); const [ready, setReady] = useState(false);
  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); setReady(true); return null; }
    try { const r = await api('/auth/me'); setUser(r.data.user); return r.data.user; }
    catch { setUser(null); setToken(null); return null; } finally { setReady(true); }
  }, []);
  useEffect(() => { refresh(); const expire = () => { setUser(null); setToken(null); }; window.addEventListener('chit-chat:auth-expired', expire); return () => window.removeEventListener('chit-chat:auth-expired', expire); }, [refresh]);
  const authenticate = async (route, values) => { const r = await api(route, json('POST', values)); setToken(r.data.token); setUser(r.data.user); return r.data.user; };
  const logout = async () => { try { if (getToken()) await api('/auth/logout', { method: 'POST' }); } finally { setToken(null); setUser(null); } };
  return <AuthContext.Provider value={{ user, setUser, ready, refresh, authenticate, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

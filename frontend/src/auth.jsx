import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState({ loading: true, isAdmin: false, username: null });

  useEffect(() => {
    api
      .me()
      .then((u) => setUser({ loading: false, ...u }))
      .catch(() => setUser({ loading: false, isAdmin: false, username: null }));
  }, []);

  const login = useCallback(async (username, password) => {
    const u = await api.login(username, password);
    setUser({ loading: false, ...u });
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser({ loading: false, isAdmin: false, username: null });
  }, []);

  // Called when the API answers 401 (e.g. the session cookie expired).
  const expire = useCallback(() => setUser({ loading: false, isAdmin: false, username: null }), []);

  return <AuthContext.Provider value={{ user, login, logout, expire }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export function RequireAdmin({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user.loading) return <p className="muted">Loading…</p>;
  if (!user.isAdmin) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return children;
}

import { createContext, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On page load, if we still have a token, ask Django who we are.
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api("/auth/me/")
      .then(setUser)
      .catch(() => clearToken()) // token is old or invalid
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const data = await api("/auth/login/", { method: "POST", body: { username, password } });
    setToken(data.token);
    setUser(await api("/auth/me/"));
  }

  async function register(form) {
    const data = await api("/auth/register/", { method: "POST", body: form });
    setToken(data.token);
    setUser(await api("/auth/me/"));
  }

  async function logout() {
    await api("/auth/logout/", { method: "POST" }).catch(() => {});
    clearToken();
    setUser(null);
  }

  async function refreshUser() {
    setUser(await api("/auth/me/"));
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

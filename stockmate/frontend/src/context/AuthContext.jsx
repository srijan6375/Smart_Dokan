import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("stockmate_user")); }
    catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const token = localStorage.getItem("stockmate_token");
      if (!token) { setLoading(false); return; }
      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
        localStorage.setItem("stockmate_user", JSON.stringify(response.data.user));
      } catch {
        localStorage.removeItem("stockmate_token");
        localStorage.removeItem("stockmate_user");
        setUser(null);
      } finally { setLoading(false); }
    }
    loadUser();
  }, []);

  async function login(email, password) {
    const response = await api.post("/auth/login", { email, password });
    const { token, user: loggedInUser } = response.data;
    localStorage.setItem("stockmate_token", token);
    localStorage.setItem("stockmate_user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  }
  async function register(formData) {
    const response = await api.post("/auth/register", formData);
    return response.data;
  }
  function logout() {
    localStorage.removeItem("stockmate_token");
    localStorage.removeItem("stockmate_user");
    setUser(null);
    window.location.href = "/login";
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

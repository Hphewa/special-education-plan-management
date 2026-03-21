import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("sep-token"));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("sep-user");
    return raw ? JSON.parse(raw) : null;
  });
  const [booting, setBooting] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setBooting(false);
      return;
    }

    let active = true;
    api
      .get("/auth/me")
      .then((response) => {
        if (!active) return;
        setUser(response.data.user);
        localStorage.setItem("sep-user", JSON.stringify(response.data.user));
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem("sep-token");
        localStorage.removeItem("sep-user");
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      booting,
      isAuthenticated: Boolean(token && user),
      async login(email, password) {
        const response = await api.post("/auth/login", { email, password });
        localStorage.setItem("sep-token", response.data.token);
        localStorage.setItem("sep-user", JSON.stringify(response.data.user));
        setToken(response.data.token);
        setUser(response.data.user);
      },
      logout() {
        localStorage.removeItem("sep-token");
        localStorage.removeItem("sep-user");
        setToken(null);
        setUser(null);
      },
    }),
    [booting, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}

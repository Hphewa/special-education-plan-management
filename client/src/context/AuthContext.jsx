import { useEffect, useMemo, useState } from "react";
import api from "../lib/api.js";
import { AuthContext } from "./authContext.js";

function normalizeUser(user) {
  if (!user) return null;

  return {
    ...user,
    _id: user._id || user.id || "",
    id: user.id || user._id || "",
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("sep-token"));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("sep-user");
    return raw ? normalizeUser(JSON.parse(raw)) : null;
  });
  const [booting, setBooting] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;

    let active = true;
    api
      .get("/auth/me")
      .then((response) => {
        if (!active) return;
        const normalizedUser = normalizeUser(response.data.user);
        setUser(normalizedUser);
        localStorage.setItem("sep-user", JSON.stringify(normalizedUser));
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
        const normalizedUser = normalizeUser(response.data.user);
        localStorage.setItem("sep-token", response.data.token);
        localStorage.setItem("sep-user", JSON.stringify(normalizedUser));
        setBooting(true);
        setToken(response.data.token);
        setUser(normalizedUser);
      },
      logout() {
        localStorage.removeItem("sep-token");
        localStorage.removeItem("sep-user");
        setBooting(false);
        setToken(null);
        setUser(null);
      },
    }),
    [booting, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

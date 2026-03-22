import { createContext, useEffect, useMemo, useState } from "react";
import api, {
  AUTH_STORAGE_KEY,
  clearStoredToken,
  extractErrorMessage,
  setStoredToken,
} from "../lib/api";

export const AuthContext = createContext(null);

const getInitialToken = () => localStorage.getItem(AUTH_STORAGE_KEY) || "";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getInitialToken);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(token ? "loading" : "anonymous");

  useEffect(() => {
    if (!token) {
      setUser(null);
      setStatus("anonymous");
      return;
    }

    let ignore = false;

    const restoreSession = async () => {
      setStatus("loading");

      try {
        const response = await api.get("/auth/me");

        if (!ignore) {
          setUser(response.data.user);
          setStatus("authenticated");
        }
      } catch (error) {
        if (!ignore) {
          clearStoredToken();
          setToken("");
          setUser(null);
          setStatus("anonymous");
          console.error(extractErrorMessage(error));
        }
      }
    };

    restoreSession();

    return () => {
      ignore = true;
    };
  }, [token]);

  const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    const nextToken = response.data.token;
    const nextUser = response.data.user;

    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setStatus("authenticated");

    return nextUser;
  };

  const logout = () => {
    clearStoredToken();
    setToken("");
    setUser(null);
    setStatus("anonymous");
  };

  const value = useMemo(
    () => ({
      token,
      user,
      status,
      login,
      logout,
      isAuthenticated: Boolean(user),
    }),
    [token, user, status]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

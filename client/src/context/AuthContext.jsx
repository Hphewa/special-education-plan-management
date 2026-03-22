import { createContext, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';
import { getApiErrorMessage } from '../services/apiClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function bootstrapAuth() {
      const token = authService.getStoredToken();
      const storedUser = authService.getStoredUser();

      if (!token) {
        if (isMounted) {
          setIsBootstrapping(false);
        }
        return;
      }

      if (storedUser && isMounted) {
        setUser(storedUser);
        setIsAuthenticated(true);
      }

      try {
        const currentUser = await authService.getCurrentUser();

        if (!isMounted) {
          return;
        }

        authService.storeSession({ user: currentUser, token });
        setUser(currentUser);
        setIsAuthenticated(true);
        setAuthError('');
      } catch (error) {
        authService.clearSession();

        if (isMounted) {
          setUser(null);
          setIsAuthenticated(false);
          setAuthError(getApiErrorMessage(error, 'Session expired.'));
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    }

    bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      isBootstrapping,
      authError,
      login: async (credentials) => {
        const session = await authService.login(credentials);
        authService.storeSession(session);
        setUser(session.user);
        setIsAuthenticated(true);
        setAuthError('');
        return session.user;
      },
      logout: () => {
        authService.clearSession();
        setUser(null);
        setIsAuthenticated(false);
        setAuthError('');
      },
      clearAuthError: () => {
        setAuthError('');
      },
    }),
    [user, isAuthenticated, isBootstrapping, authError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

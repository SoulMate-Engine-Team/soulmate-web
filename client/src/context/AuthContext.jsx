import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  // On page load, turn a stored token back into a user (or drop it if it expired)
  useEffect(() => {
    if (!tokenStore.get()) return;
    authService
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStore.set(null))
      .finally(() => setLoading(false));
  }, []);

  const finishAuth = useCallback(({ token, user }) => {
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin: user?.role === 'admin',
      isDeveloper: Boolean(user), // every signed-in account can publish
      login: async (login, password) => finishAuth(await authService.login(login, password)),
      register: async (data) => finishAuth(await authService.register(data)),
      logout: () => {
        tokenStore.set(null);
        setUser(null);
      },
      setUser
    }),
    [user, loading, finishAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

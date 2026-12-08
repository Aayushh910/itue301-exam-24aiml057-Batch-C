import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

const AUTH_STORAGE_KEY = 'swiftparcel_auth';

export const AuthContext = createContext(null);

const readStoredAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { customer: null, token: null };
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token && parsed.customer) {
      return {
        customer: parsed.customer,
        token: parsed.token,
      };
    }
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
  return { customer: null, token: null };
};

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState(() => readStoredAuth());

  useEffect(() => {
    const handleStorageSync = (event) => {
      if (event.key === AUTH_STORAGE_KEY) {
        setAuthState(readStoredAuth());
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  const login = useCallback(({ customer, token }) => {
    if (!customer || !token) {
      throw new Error('Valid customer profile and JWT token are required for login.');
    }
    const nextState = { customer, token };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState));
    setAuthState(nextState);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthState({ customer: null, token: null });
  }, []);

  const role = authState.customer?.role || null;

  const value = useMemo(
    () => ({
      customer: authState.customer,
      token: authState.token,
      role,
      login,
      logout,
    }),
    [authState.customer, authState.token, role, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

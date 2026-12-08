import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_STORAGE_KEY, UNAUTHORIZED_EVENT } from '../services/api.js';

export const AuthContext = createContext(null);

const decodeTokenPayload = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

const getTokenExpirationMs = (token) => {
  const payload = decodeTokenPayload(token);
  if (!payload || typeof payload.exp !== 'number') return null;
  return payload.exp * 1000;
};

const isTokenValid = (token) => {
  const expMs = getTokenExpirationMs(token);
  if (!expMs) return false;
  return expMs > Date.now();
};

const readStoredAuth = () => {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { customer: null, token: null };
    const parsed = JSON.parse(raw);
    const user = parsed?.customer || parsed?.user;
    if (parsed?.token && user && isTokenValid(parsed.token)) {
      return {
        customer: user,
        token: parsed.token,
      };
    }
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
  }
  return { customer: null, token: null };
};

export const getDefaultRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'agent') return '/agent';
  if (role === 'customer') return '/dashboard';
  return '/';
};

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState({ customer: null, token: null });
  const [isAuthReady, setIsAuthReady] = useState(false);

  const logout = useCallback(() => {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthState({ customer: null, token: null });
  }, []);

  useEffect(() => {
    setAuthState(readStoredAuth());
    setIsAuthReady(true);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (!authState.token) return undefined;
    const expMs = getTokenExpirationMs(authState.token);
    if (!expMs) {
      logout();
      return undefined;
    }

    const remainingMs = expMs - Date.now();
    if (remainingMs <= 0) {
      logout();
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      logout();
    }, remainingMs);

    return () => window.clearTimeout(timerId);
  }, [authState.token, logout]);

  const login = useCallback(({ customer, user, token }) => {
    const authUser = customer || user;
    if (!authUser || !token || !isTokenValid(token)) {
      throw new Error('Valid user profile and unexpired JWT token are required.');
    }
    const nextState = { customer: authUser, token };
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState));
    setAuthState(nextState);
  }, []);

  const role = authState.customer?.role || null;

  const value = useMemo(
    () => ({
      customer: authState.customer,
      token: authState.token,
      role,
      isAuthReady,
      login,
      logout,
    }),
    [authState.customer, authState.token, role, isAuthReady, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

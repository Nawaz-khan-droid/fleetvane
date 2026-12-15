'use client';

import React, { createContext, useContext, useReducer, useCallback, useEffect, ReactNode } from 'react';
import type { UserPayload, UserRole } from '@/types';
import { setOnSessionExpired, setOnTokenRefreshed, setAuthToken, refreshAccessToken } from '@/lib/fetchWithAuth';

// ─── State Shape ─────────────────────────────────────────────
interface AuthState {
  user: UserPayload | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

// ─── Actions ─────────────────────────────────────────────────
type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'LOGIN_SUCCESS'; payload: { user: UserPayload; token: string } }
  | { type: 'LOGOUT' }
  | { type: 'SET_ERROR'; payload: string | null };

// ─── Reducer: Pure state transitions ─────────────────────────
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'LOGIN_SUCCESS':
      setAuthToken(action.payload.token); // Fix race condition by setting it synchronously
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('fleetvane_token', action.payload.token);
          localStorage.setItem('fleetvane_user', JSON.stringify(action.payload.user));
        } catch {}
      }
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isLoading: false,
        error: null,
      };
    case 'LOGOUT':
      setAuthToken(null);
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('fleetvane_token');
          localStorage.removeItem('fleetvane_user');
        } catch {}
      }
      return { user: null, token: null, isLoading: false, error: null };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    default:
      return state;
  }
}

// ─── Helper: decode JWT payload claims safely ────────────────
function parseJwtClaims(token?: string | null): Record<string, any> | null {
  if (!token || typeof window === 'undefined') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isJwtExpired(token?: string | null, leewaySeconds = 30): boolean {
  const claims = parseJwtClaims(token);
  if (!claims || typeof claims.exp !== 'number') return true;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return claims.exp <= nowSeconds + leewaySeconds;
}

// ─── Helper: normalize user payload ─────────────────────────
function normalizeUser(rawUser: any, token?: string | null): UserPayload {
  if (!rawUser) return rawUser;
  const claims = parseJwtClaims(token);
  const id = rawUser.userId || rawUser.id || claims?.id || '';
  const rawCompanyId = rawUser.companyId ?? claims?.companyId;
  const isDemo = rawUser.isDemo !== undefined ? Boolean(rawUser.isDemo) : Boolean(claims?.isDemo);
  return {
    ...rawUser,
    userId: String(id),
    id: String(id),
    companyId: rawCompanyId !== undefined && rawCompanyId !== null ? Number(rawCompanyId) : undefined,
    isDemo,
  };
}

// ─── Context ─────────────────────────────────────────────────
interface AuthContextValue {
  state: AuthState;
  login: (email: string, password: string) => Promise<UserPayload>;
  signup: (name: string, email: string, password: string, acceptedTerms?: boolean) => Promise<void>;
  logout: () => void;
  deleteAccount: () => Promise<void>;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
  updateSessionToken?: (token: string, user: UserPayload) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    token: null,
    isLoading: true,
    error: null,
  });

  // On mount, restore valid non-expired token or refresh via HttpOnly cookie
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof window !== 'undefined') {
          const savedToken = localStorage.getItem('fleetvane_token');
          const savedUser = localStorage.getItem('fleetvane_user');
          if (savedToken && savedUser && !isJwtExpired(savedToken, 30)) {
            try {
              let user = normalizeUser(JSON.parse(savedUser), savedToken);
              // Refresh /api/auth/me once if older cached user lacks isDemo
              if (JSON.parse(savedUser)?.isDemo === undefined) {
                const meRes = await fetch('/api/auth/me', {
                  headers: { Authorization: `Bearer ${savedToken}` },
                }).catch(() => null);
                if (meRes && meRes.ok) {
                  const meData = await meRes.json().catch(() => null);
                  if (meData) user = normalizeUser(meData, savedToken);
                }
              }
              dispatch({
                type: 'LOGIN_SUCCESS',
                payload: { user, token: savedToken },
              });
              return;
            } catch {}
          }
        }
        const res = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          const token = data.token || data.accessToken;
          const user = normalizeUser(data.user, token);
          dispatch({
            type: 'LOGIN_SUCCESS',
            payload: { user, token },
          });
        } else {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('fleetvane_token');
            localStorage.removeItem('fleetvane_user');
          }
          dispatch({ type: 'LOGOUT' });
        }
      } catch (err) {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };
    initAuth();
  }, []);

  // We no longer rely on useEffect to sync the token to prevent race conditions during route transitions.
  // The token is now set synchronously in the reducer.

  // Register session-expired, token-refresh, and proactive renewal handlers
  useEffect(() => {
    const clearAndLogout = () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('fleetvane_token');
        localStorage.removeItem('fleetvane_user');
      }
      dispatch({ type: 'LOGOUT' });
    };

    setOnSessionExpired(clearAndLogout);

    setOnTokenRefreshed((newToken, rawUser) => {
      if (typeof window === 'undefined') return;
      try {
        const stored = localStorage.getItem('fleetvane_user');
        const parsedStored = stored ? JSON.parse(stored) : null;
        const userSource = rawUser ?? parsedStored;
        if (userSource) {
          const user = normalizeUser(userSource, newToken);
          dispatch({
            type: 'LOGIN_SUCCESS',
            payload: { user, token: newToken },
          });
        }
      } catch {
        setAuthToken(newToken);
      }
    });

    const handleRefreshRequest = async () => {
      const next = await refreshAccessToken();
      if (!next && typeof window !== 'undefined' && localStorage.getItem('fleetvane_token')) {
        clearAndLogout();
      }
    };
    window.addEventListener('fleetvane:refresh-token', handleRefreshRequest);

    const refreshInterval = window.setInterval(() => {
      const currentToken = localStorage.getItem('fleetvane_token');
      if (currentToken && isJwtExpired(currentToken, 120)) {
        void handleRefreshRequest();
      }
    }, 60_000);

    return () => {
      setOnSessionExpired(null);
      setOnTokenRefreshed(null);
      window.removeEventListener('fleetvane:refresh-token', handleRefreshRequest);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.detail || 'Login failed');
      const token = data.token || data.accessToken;
      const user: UserPayload = normalizeUser(data.user, token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
      return user;
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
      throw err;
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string, acceptedTerms = false) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          acceptedTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.detail || 'Signup failed');
      // Auto-login after signup
      const token = data.token || data.accessToken;
      const user: UserPayload = normalizeUser(data.user, token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: (err as Error).message });
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) {
      console.error(e);
    }
    dispatch({ type: 'LOGOUT' });
  }, []);

  const deleteAccount = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('fleetvane_token') : state.token;
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch('/api/auth/account', {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || body.message || body.error || 'Failed to delete account');
    }
    dispatch({ type: 'LOGOUT' });
  }, [state.token]);

  const hasRole = useCallback(
    (roles: UserRole | UserRole[]) => {
      if (!state.user) return false;
      const arr = Array.isArray(roles) ? roles : [roles];
      return arr.includes(state.user.role as UserRole);
    },
    [state.user]
  );

  const updateSessionToken = useCallback((token: string, user: UserPayload) => {
    dispatch({ type: 'LOGIN_SUCCESS', payload: { user: normalizeUser(user, token), token } });
  }, []);

  return (
    <AuthContext.Provider value={{ state, login, signup, logout, deleteAccount, hasRole, updateSessionToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

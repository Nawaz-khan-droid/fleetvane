'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// ─── Router state ─────────────────────────────────────────────
interface RouterState {
  route: string;
  params: Record<string, string>;
  previousRoute: string;
}

interface RouterContextValue {
  route: string;
  params: Record<string, string>;
  previousRoute: string;
  navigate: (path: string, params?: Record<string, string>) => void;
  goBack: () => void;
}

const RouterContext = createContext<RouterContextValue | undefined>(undefined);

function normalizeRoutePath(rawPath: string): string {
  let clean = (rawPath || '/').trim().replace(/^#+/, '');
  const qIndex = clean.indexOf('?');
  if (qIndex >= 0) clean = clean.slice(0, qIndex);
  clean = clean.replace(/\/+/g, '/');
  if (!clean.startsWith('/')) clean = '/' + clean;
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1);
  return clean || '/';
}

function parseQueryParams(search: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (!search) return params;
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  searchParams.forEach((val, key) => {
    params[key] = val;
  });
  return params;
}

function parseBrowserLocation(): { route: string; params: Record<string, string>; promotedFromHash: boolean } {
  if (typeof window === 'undefined') {
    return { route: '/', params: {}, promotedFromHash: false };
  }

  // Promote legacy `#/path?x=1` URLs into clean path URLs without `#`
  const rawHash = window.location.hash || '';
  if (rawHash.startsWith('#/')) {
    const hashBody = rawHash.replace(/^#+/, '');
    const [hashPath, hashQs] = hashBody.split('?');
    const cleanRoute = normalizeRoutePath(hashPath);
    const mergedParams = {
      ...parseQueryParams(window.location.search),
      ...parseQueryParams(hashQs ? `?${hashQs}` : ''),
    };
    const qs = Object.keys(mergedParams).length > 0 ? `?${new URLSearchParams(mergedParams).toString()}` : '';
    window.history.replaceState(null, '', `${cleanRoute}${qs}`);
    return { route: cleanRoute, params: mergedParams, promotedFromHash: true };
  }

  return {
    route: normalizeRoutePath(window.location.pathname),
    params: parseQueryParams(window.location.search),
    promotedFromHash: false,
  };
}

// ─── Provider ─────────────────────────────────────────────────
export function RouterProvider({
  children,
  initialRoute = '/',
}: {
  children: ReactNode;
  initialRoute?: string;
}) {
  const [state, setState] = useState<RouterState>(() => ({
    route: normalizeRoutePath(initialRoute),
    params: {},
    previousRoute: '/',
  }));

  // Sync query params, normalize any legacy hash URLs, and listen for Back/Forward navigation
  useEffect(() => {
    const syncFromBrowser = () => {
      const parsed = parseBrowserLocation();
      setState((prev) => ({
        route: parsed.route,
        params: parsed.params,
        previousRoute: prev.route === parsed.route ? prev.previousRoute : prev.route,
      }));
    };

    syncFromBrowser();
    window.addEventListener('popstate', syncFromBrowser);
    window.addEventListener('hashchange', syncFromBrowser);
    return () => {
      window.removeEventListener('popstate', syncFromBrowser);
      window.removeEventListener('hashchange', syncFromBrowser);
    };
  }, []);

  const navigate = useCallback((path: string, params?: Record<string, string>) => {
    const trimmed = path.trim().replace(/^#+/, '');
    const [rawPathPart, inlineQs] = trimmed.split('?');
    const cleanPath = normalizeRoutePath(rawPathPart);

    const mergedParams: Record<string, string> = {
      ...parseQueryParams(inlineQs ? `?${inlineQs}` : ''),
      ...(params || {}),
    };
    const qs =
      Object.keys(mergedParams).length > 0
        ? `?${new URLSearchParams(mergedParams).toString()}`
        : '';
    const nextUrl = `${cleanPath}${qs}`;

    if (typeof window !== 'undefined') {
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== nextUrl || window.location.hash) {
        window.history.pushState(null, '', nextUrl);
      }
      window.scrollTo(0, 0);
    }

    setState((prev) => ({
      route: cleanPath,
      params: mergedParams,
      previousRoute: prev.route === cleanPath ? prev.previousRoute : prev.route,
    }));
  }, []);

  const goBack = useCallback(() => {
    setState((prev) => {
      const target = normalizeRoutePath(prev.previousRoute || '/');
      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', target);
        window.scrollTo(0, 0);
      }
      return { route: target, params: {}, previousRoute: '/' };
    });
  }, []);

  return (
    <RouterContext.Provider value={{ ...state, navigate, goBack }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={state.route}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}

export function useSafeRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (ctx) return ctx;
  return {
    route: typeof window !== 'undefined' ? normalizeRoutePath(window.location.pathname) : '/',
    params: {},
    previousRoute: '/',
    navigate: (path: string) => {
      if (typeof window !== 'undefined') {
        window.location.href = normalizeRoutePath(path);
      }
    },
    goBack: () => {
      if (typeof window !== 'undefined') {
        window.history.back();
      }
    },
  };
}

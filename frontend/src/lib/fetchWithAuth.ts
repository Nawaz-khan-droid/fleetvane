import { toast } from 'sonner';

let onSessionExpired: (() => void) | null = null;
let onTokenRefreshed: ((token: string, user?: unknown) => void) | null = null;
let authToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setOnSessionExpired(handler: (() => void) | null) {
  onSessionExpired = handler;
}

export function setOnTokenRefreshed(handler: ((token: string, user?: unknown) => void) | null) {
  onTokenRefreshed = handler;
}

export function setAuthToken(token: string | null) {
  authToken = token;
}

const AUTH_ENDPOINTS = ['/api/auth/login', '/api/auth/signup', '/api/auth/refresh', '/api/auth/logout'];

export function triggerSessionExpired() {
  toast.error('Session expired. Please log in again.', { duration: 5000 });
  onSessionExpired?.();
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      const newToken: string | null = data?.token || data?.accessToken || null;
      if (!newToken) return null;

      setAuthToken(newToken);
      onTokenRefreshed?.(newToken, data?.user);
      return newToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

function buildHeaders(initHeaders?: HeadersInit, body?: BodyInit | null, token?: string | null): Headers {
  const headers = new Headers(initHeaders);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && body && typeof body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}

export async function fetchWithAuth(url: string, init?: RequestInit): Promise<Response> {
  const isAuthEndpoint = AUTH_ENDPOINTS.some((ep) => url.includes(ep));
  const headers = buildHeaders(init?.headers, init?.body, authToken);

  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && !isAuthEndpoint) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      const retryHeaders = buildHeaders(init?.headers, init?.body, null);
      retryHeaders.set('Authorization', `Bearer ${newToken}`);
      return fetch(url, { ...init, headers: retryHeaders });
    }
    triggerSessionExpired();
  }
  return res;
}

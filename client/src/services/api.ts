const FALLBACK_API_URL = import.meta.env.DEV
  ? '/api'
  : 'https://rashtrareport.vercel.app/api';

export function sanitizeEnvUrl(rawUrl: string): string {
  let clean = rawUrl.trim().replace(/^['"]|['"]$/g, '');
  // Extract URL if a Markdown link like [url](url) was pasted into Vercel env vars
  const mdMatch = clean.match(/^\[[^\]]*\]\(([^)]+)\)$/);
  if (mdMatch?.[1]) {
    clean = mdMatch[1].trim();
  }
  return clean.replace(/\/+$/, '');
}

export function normalizeApiBase(rawUrl: string): string {
  const clean = sanitizeEnvUrl(rawUrl);
  if (!clean) return FALLBACK_API_URL;
  const withoutDuplicateApi = clean.replace(/(\/api)+$/i, '');
  return withoutDuplicateApi ? `${withoutDuplicateApi}/api` : '/api';
}

export const API_BASE = normalizeApiBase(import.meta.env.VITE_API_URL || FALLBACK_API_URL);

let memoryCsrfToken = '';

function getCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
}

async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const existing = memoryCsrfToken || getCookie('rr_csrf');
    if (existing) {
      memoryCsrfToken = existing;
      return existing;
    }
  }
  try {
    const res = await fetch(`${API_BASE}/auth/csrf`, { credentials: 'include' });
    const data = await res.json();
    const token = data?.csrfToken || getCookie('rr_csrf') || '';
    if (token) memoryCsrfToken = token;
    return token;
  } catch {
    return '';
  }
}

export class ApiClientError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { isMultipart?: boolean } = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  const runRequest = async (forceRefreshCsrf = false) => {
    const headers = new Headers(options.headers || {});
    if (!options.isMultipart && options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (isMutation) {
      const csrf = await ensureCsrfToken(forceRefreshCsrf);
      if (csrf) headers.set('X-CSRF-Token', csrf);
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });

    const isJson = res.headers.get('content-type')?.includes('application/json');
    const payload = isJson ? await res.json().catch(() => null) : null;
    return { res, payload };
  };

  let { res, payload } = await runRequest(false);

  if (
    !res.ok &&
    res.status === 403 &&
    isMutation &&
    typeof payload?.message === 'string' &&
    payload.message.toLowerCase().includes('csrf')
  ) {
    memoryCsrfToken = '';
    ({ res, payload } = await runRequest(true));
  }

  if (payload && typeof payload === 'object' && typeof payload.csrfToken === 'string') {
    memoryCsrfToken = payload.csrfToken;
  }
  if (res.ok && path === '/auth/logout') {
    memoryCsrfToken = '';
  }

  if (!res.ok) {
    throw new ApiClientError(res.status, payload?.message || `Request failed (${res.status})`);
  }

  if (payload === null && res.status !== 204) {
    throw new ApiClientError(res.status, 'Invalid or empty response from API server');
  }

  return (payload ?? ({} as T)) as T;
}

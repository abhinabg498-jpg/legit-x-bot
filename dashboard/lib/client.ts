// language: TypeScript, dashboard — browser API client with automatic CSRF header
'use client';

let cachedToken: string | null = null;

/** Fetch the session's CSRF token (cached per page lifetime). */
export async function getCsrfToken(force = false): Promise<string> {
  if (cachedToken && !force) return cachedToken;
  const res = await fetch('/api/csrf', { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not obtain CSRF token');
  const data = await res.json() as { csrfToken: string };
  cachedToken = data.csrfToken;
  return cachedToken;
}

/**
 * Fetch wrapper for dashboard API calls. Attaches the CSRF header and JSON
 * content-type on mutations, and retries once on a CSRF failure (token rotation).
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== 'GET' && method !== 'HEAD') {
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    let token = await getCsrfToken();
    headers.set('X-CSRF-Token', token);
    let res = await fetch(input, { ...init, headers });
    if (res.status === 403) {
      token = await getCsrfToken(true);
      headers.set('X-CSRF-Token', token);
      res = await fetch(input, { ...init, headers });
    }
    return res;
  }
  return fetch(input, init);
}

/** POST/PATCH/DELETE JSON and return the parsed body (throws with server error message). */
export async function apiJson<T = unknown>(input: string, method: string, body: unknown): Promise<T> {
  const res = await apiFetch(input, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

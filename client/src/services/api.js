// Thin fetch wrapper used by every service file. Attaches the JWT and turns error responses into exceptions.
export const API_URL = (import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');

const TOKEN_KEY = 'soulmate.token';

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t) => {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable: stay signed in for this tab only */
    }
  }
};

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function request(path, { method = 'GET', body, query, form } = {}) {
  const url = new URL(`${API_URL}/api${path}`);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)) {
        url.searchParams.set(k, Array.isArray(v) ? v.join(',') : v);
      }
    });
  }

  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, { method, headers, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.details);
  return data;
}

// Image paths from the API ("/api/images/3") need the API origin in front of them
export function assetUrl(path) {
  if (!path) return null;
  return path.startsWith('/api/') ? `${API_URL}${path}` : path;
}

export const downloadUrl = (gameId, platform) => `${API_URL}/api/games/${gameId}/download?platform=${platform}`;

const STORAGE_MODE_KEY = 'sprintforge_api_mode';
const STORAGE_URL_KEY = 'sprintforge_api_url';
const STORAGE_TOKEN_KEY = 'sprintforge_auth_token';

export const DEFAULT_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function getApiConfig() {
  return {
    mode: localStorage.getItem(STORAGE_MODE_KEY) || 'mock',
    baseUrl: localStorage.getItem(STORAGE_URL_KEY) || DEFAULT_API_URL,
    token: localStorage.getItem(STORAGE_TOKEN_KEY) || '',
  };
}

export function saveApiConfig({ mode, baseUrl }) {
  if (mode) localStorage.setItem(STORAGE_MODE_KEY, mode);
  if (baseUrl !== undefined) localStorage.setItem(STORAGE_URL_KEY, baseUrl.trim() || DEFAULT_API_URL);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(STORAGE_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const { baseUrl, token } = getApiConfig();
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${normalizedBase}${normalizedPath}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMessage = (data && data.message) || `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return data;
}

export async function checkBackendHealth(customBaseUrl) {
  const target = (customBaseUrl || getApiConfig().baseUrl).replace(/\/+$/, '');
  const startedAt = performance.now();
  try {
    const response = await fetch(`${target}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    if (!response.ok) {
      return { ok: false, status: response.status, latencyMs, message: `Returned HTTP ${response.status}` };
    }
    const payload = await response.json().catch(() => ({}));
    return { ok: true, status: response.status, latencyMs, payload };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      latencyMs: Math.round(performance.now() - startedAt),
      message: err instanceof Error ? err.message : 'Network unreachable',
    };
  }
}

import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK !== 'false';

const TOKEN_STORAGE_KEY = 'nirogsetu_access_token';
let inMemoryToken = null;
let unauthorizedHandler = null;

function readSessionToken() {
  if (inMemoryToken) return inMemoryToken;
  try {
    const stored = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (stored) inMemoryToken = stored;
    return stored;
  } catch {
    return null;
  }
}

export function setAccessToken(token) {
  inMemoryToken = token || null;
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getAccessToken() {
  return readSessionToken();
}

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = readSessionToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && typeof unauthorizedHandler === 'function') {
      const reqUrl = error?.config?.url || '';
      if (!reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/register')) {
        unauthorizedHandler();
      }
    }
    const details = error?.response?.data?.details;
    const detailSuffix = Array.isArray(details) && details.length ? ` (${details.join('; ')})` : '';
    const message =
      (error?.response?.data?.message || error?.message || 'An unexpected network error occurred.') +
      detailSuffix;
    const err = new Error(message);
    err.status = status;
    return Promise.reject(err);
  }
);

export async function downloadAuthorizedFile(path, fallbackFileName = 'document.pdf') {
  const token = readSessionToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let message = 'Unable to download file';
    try {
      const json = await response.json();
      if (json?.message) message = json.message;
    } catch {
      // Keep fallback message
    }
    throw new Error(message);
  }
  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const match = /filename="([^"]+)"/i.exec(disposition);
  const fileName = match?.[1] || fallbackFileName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default axiosClient;

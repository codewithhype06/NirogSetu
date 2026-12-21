import axios from 'axios';

/**
 * Pre-configured Axios client for future Express/MongoDB backend integration.
 * In the current frontend-only phase (VITE_USE_MOCK !== 'false'), service modules
 * resolve against the local reactive mock store instead of hitting the network.
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK !== 'false';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    // Future integration: attach HTTP-only cookie or in-memory bearer token
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';
    return Promise.reject(new Error(message));
  }
);

export default axiosClient;

import axios from 'axios';

// Resolve base API URL (supports REACT_APP_API_URL or defaults to localhost 5001 / 5000 / relative /api)
const rawDevApiUrl = (process.env.REACT_APP_API_URL || 'https://construction-crm-nevb.onrender.com/api').trim().replace(/\/+$/, '');
const DEFAULT_API_URL = rawDevApiUrl.endsWith('/api') ? rawDevApiUrl : `${rawDevApiUrl}/api`;

// Create isolated Axios instance specifically for developer portal
// This prevents regular CRM interceptors from force-redirecting to /login on 401
const devApi = axios.create({
  baseURL: DEFAULT_API_URL,
  withCredentials: true, // Send and receive HttpOnly session cookies
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

const TOKEN_KEY = 'dev_credit_session_token';

export const getSessionToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || null;
  } catch (e) {
    return null;
  }
};

export const setSessionToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch (e) {}
};

export const clearSessionToken = () => {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch (e) {}
};

// Add token in Authorization header as fallback if cookies are partitioned across ports in dev
devApi.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const devCreditService = {
  // Check if developer portal is enabled
  checkStatus: async () => {
    try {
      const res = await devApi.get('/developer-credit/status');
      return res.data;
    } catch (err) {
      return { success: false, enabled: false };
    }
  },

  // Authenticate into developer portal
  login: async (username, password) => {
    const res = await devApi.post('/developer-credit/login', { username, password });
    if (res.data?.token) {
      setSessionToken(res.data.token);
    }
    return res.data;
  },

  // Fetch verified developer profile
  getProfile: async () => {
    const res = await devApi.get('/developer-credit/me');
    return res.data;
  },

  // Terminate developer session
  logout: async () => {
    try {
      await devApi.post('/developer-credit/logout');
    } finally {
      clearSessionToken();
    }
  },

  // Get active session token
  getToken: getSessionToken,
  setToken: setSessionToken,
  clearToken: clearSessionToken,
};

export default devCreditService;


import apiClient, { unwrapResponse } from './apiClient';

const USER_STORAGE_KEY = 'sepms_user';
const TOKEN_STORAGE_KEY = 'sepms_token';

const authService = {
  async login(payload) {
    const response = await apiClient.post('/auth/login', payload);
    return unwrapResponse(response);
  },
  async forgotPassword(payload) {
    const response = await apiClient.post('/auth/forgot-password', payload);
    return unwrapResponse(response);
  },
  async getCurrentUser() {
    const response = await apiClient.get('/auth/me');
    const data = unwrapResponse(response);
    return data?.user ?? data;
  },
  storeSession({ user, token }) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  },
  getStoredUser() {
    const user = localStorage.getItem(USER_STORAGE_KEY);
    return user ? JSON.parse(user) : null;
  },
  getStoredToken() {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  },
  clearSession() {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  },
};

export default authService;

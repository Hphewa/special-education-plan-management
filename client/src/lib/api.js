import axios from "axios";

export const AUTH_STORAGE_KEY = "sep-auth-token";

export const getStoredToken = () => localStorage.getItem(AUTH_STORAGE_KEY) || "";

export const setStoredToken = (token) => {
  localStorage.setItem(AUTH_STORAGE_KEY, token);
};

export const clearStoredToken = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
};

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const extractErrorMessage = (error) => {
  const apiMessage =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.errors?.[0]?.msg;

  return apiMessage || error.message || "Something went wrong";
};

export default api;

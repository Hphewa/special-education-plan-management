import axios from 'axios';

const apiClient = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('sepms_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export function unwrapResponse(response) {
  const payload = response?.data;

  if (payload && typeof payload === 'object' && 'success' in payload) {
    return payload.data;
  }

  return payload;
}

export function getApiErrorMessage(error, fallback = 'Something went wrong.') {
  const responseMessage = error?.response?.data?.message;

  if (responseMessage) {
    return responseMessage;
  }

  if (error?.message) {
    return error.message;
  }

  return fallback;
}

export default apiClient;

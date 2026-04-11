import axios from "axios";

let nextRequestId = 0;
const activeControllers = new Map();

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}/api`,
});

api.interceptors.request.use((config) => {
  const requestId = ++nextRequestId;
  const controller = new AbortController();
  const token = localStorage.getItem("sep-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.signal = config.signal || controller.signal;
  config.metadata = {
    ...(config.metadata || {}),
    requestId,
  };
  activeControllers.set(requestId, controller);
  return config;
});

const clearActiveController = (config) => {
  const requestId = config?.metadata?.requestId;
  if (requestId) activeControllers.delete(requestId);
};

api.interceptors.response.use(
  (response) => {
    clearActiveController(response.config);
    return response;
  },
  (error) => {
    clearActiveController(error.config);
    return Promise.reject(error);
  }
);

export function cancelActiveRequests(reason = "Request canceled.") {
  activeControllers.forEach((controller) => controller.abort(reason));
  activeControllers.clear();
}

export function isRequestCanceled(error) {
  return axios.isCancel(error) || error?.code === "ERR_CANCELED" || error?.name === "CanceledError";
}

export default api;

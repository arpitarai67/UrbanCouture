import axios from "axios";
import { apiList } from "./apiList";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Shared promise: while a refresh is running, everyone waits on this same one
let refreshPromise = null;

// Endpoints where a 401 means "wrong credentials / no session", not "expired token"
const NO_REFRESH_URLS = [apiList.login, apiList.register, apiList.refresh, apiList.logout];

// Set by AuthContext so the interceptor can tell React "session is over"
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => {
  onSessionExpired = fn;
};

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    const shouldRefresh =
      status === 401 &&
      original &&
      !original._retry &&
      !NO_REFRESH_URLS.includes(original.url);

    if (shouldRefresh) {
      original._retry = true;

      try {
        // Start a refresh only if one isn't already running
        if (!refreshPromise) {
          refreshPromise = axiosClient
            .post(apiList.refresh)
            .finally(() => {
              refreshPromise = null;
            });
        }
        await refreshPromise;

        // Cookies are renewed; replay the original request
        return axiosClient(original);
      } catch {
        // Refresh failed: the session is really over
        onSessionExpired();
      }
    }

    const message =
      error.response?.data?.message || error.message || "Something went wrong";

    return Promise.reject({
      status,
      message,
      errors: error.response?.data?.errors,
    });
  }
);

export default axiosClient;
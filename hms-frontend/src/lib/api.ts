import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/store/auth";

/**
 * Shared Axios client: attaches the access token and refreshes it on 401.
 * "ngrok-skip-browser-warning" is required whenever the app is accessed
 * through an ngrok free-tier tunnel - ngrok otherwise intercepts every
 * request (including this XHR/fetch traffic, not just the page load) with
 * an HTML "you are about to visit..." interstitial instead of forwarding
 * it, which breaks login and every other API call. The header is a no-op
 * outside of ngrok, so it's always safe to send.
 */
export const api = axios.create({
  baseURL: "/api/v1",
  headers: { "ngrok-skip-browser-warning": "true" },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) throw new Error("No refresh token");
  const { data } = await axios.post(
    "/api/v1/auth/refresh",
    { refreshToken },
    { headers: { "ngrok-skip-browser-warning": "true" } }
  );
  const newToken = data.data.accessToken as string;
  useAuthStore.getState().setAccessToken(newToken);
  return newToken;
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retried?: boolean };
    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      try {
        refreshing = refreshing ?? refreshAccessToken();
        const token = await refreshing;
        refreshing = null;
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch (e) {
        refreshing = null;
        useAuthStore.getState().clear();
        window.location.href = "/login";
        return Promise.reject(e);
      }
    }
    return Promise.reject(error);
  }
);

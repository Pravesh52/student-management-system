import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sms_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !String(error.config?.url).includes("/auth/login")) {
      localStorage.removeItem("sms_token");
      localStorage.removeItem("sms_user");
      const target = window.location.pathname.startsWith("/admin") ? "/admin" : "/login";
      if (window.location.pathname !== target) window.location.href = target;
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Something went wrong.";
}
// Backend ka origin (uploads ki photo / files ke liye)
export const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
export const assetUrl = (p) => (!p ? "" : /^https?:/.test(p) ? p : API_ORIGIN + p);

export default api;

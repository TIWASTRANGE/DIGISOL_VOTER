import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => {
    // A wrong NEXT_PUBLIC_API_URL usually returns an HTML page with status 200; fail loudly instead of handing pages a string.
    if (!String(res.headers["content-type"] ?? "").includes("application/json")) {
      console.error(`Expected JSON from ${res.config.baseURL}${res.config.url}, got ${res.headers["content-type"]}. Check NEXT_PUBLIC_API_URL.`);
      return Promise.reject({ response: { status: res.status, data: { error: "The server sent an unexpected response. The API address may be misconfigured." } } });
    }
    return res;
  },
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('admin_token');
      if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(err);
  }
);

type ApiErrorBody = { error?: string; errors?: { msg: string; path?: string }[] };

// Human-readable message from an API failure (handler errors or express-validator errors).
export function apiError(err: unknown, fallback: string): string {
  const res = (err as { response?: { status?: number; data?: ApiErrorBody } }).response;
  if (!res) return "Can't reach the server. Check your connection and try again.";
  const v = res.data?.errors?.[0];
  if (v) return v.path ? `Check the ${v.path.replace(/_/g, " ")} field: ${v.msg.toLowerCase()}` : v.msg;
  return res.data?.error || fallback;
}

export default api;

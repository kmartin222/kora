import { getBackendToken } from "@/lib/api/backendAuthStore";

const BASE_URL = import.meta.env.VITE_BACKEND_API_URL || "http://localhost:4000/api";

export class BackendApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = "BackendApiError";
    this.status = status;
    this.body = body;
  }
}

/** Thin fetch wrapper for the Node/Express backend — the only way any new
 * feature code talks to it. Never called with a Supabase client anywhere
 * near it; this is a fully separate API surface. */
async function request(path, { method = "GET", body, headers, signal } = {}) {
  const token = getBackendToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    signal,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new BackendApiError(data?.error || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export const backendClient = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
};

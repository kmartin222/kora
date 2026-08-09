// A tiny, framework-free token store for the new Node/Express backend's
// JWT. Kept separate from React state so backendClient.js (plain fetch
// calls, no hooks) can read the current token without a provider tree.
// Persisted to sessionStorage only — it's a short-lived bridge token, not
// something worth surviving a browser restart.

const STORAGE_KEY = "fleetguard.backendToken";

let currentToken = null;
try {
  currentToken = sessionStorage.getItem(STORAGE_KEY);
} catch {
  // sessionStorage unavailable (e.g. some embedded webviews) — fall back
  // to in-memory only for the life of this tab.
}

const listeners = new Set();

export function getBackendToken() {
  return currentToken;
}

export function setBackendToken(token) {
  currentToken = token;
  try {
    if (token) sessionStorage.setItem(STORAGE_KEY, token);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  for (const listener of listeners) listener(token);
}

export function subscribeBackendToken(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

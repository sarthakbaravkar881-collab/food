// Centralized authenticated API client for RescuePlate AI.
// Attaches fresh Firebase ID tokens in the Authorization Bearer header.
// Never stores passwords or manually writes auth tokens into localStorage.

import { getFirebaseIdToken, logoutFirebase } from "../firebase.js";

const API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  (window.location.protocol === "http:" || window.location.protocol === "https:"
    ? window.location.origin
    : "http://127.0.0.1:8000");

export async function apiFetch(path, options = {}) {
  const token = await getFirebaseIdToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    await logoutFirebase().catch(() => {});
    const err = new Error("Your session has expired. Please sign in again.");
    err.status = 401;
    throw err;
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.detail || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return body;
}

export async function fetchCurrentProfile() {
  return apiFetch("/api/auth/me");
}

export async function registerFirebaseProfile(payload) {
  return apiFetch("/api/auth/firebase/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

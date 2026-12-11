const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const BASE = `${API_URL}/api/listings`;
const AUTH_BASE = `${API_URL}/api/auth`;
const TOKEN_KEY = "triforge_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  if (res.status === 204) return null;

  return res.json();
}

export const api = {
  list: (opts = {}) => {
    const params = new URLSearchParams();

    if (opts.q) params.set("q", opts.q);
    if (opts.mine) params.set("mine", "1");

    const qs = params.toString();

    return fetch(`${BASE}${qs ? `?${qs}` : ""}`, {
      headers: { ...authHeaders() },
    }).then(handle);
  },

  stats: () =>
    fetch(`${BASE}/stats`).then(handle),

  leaderboard: () =>
    fetch(`${BASE}/leaderboard`).then(handle),

  create: (payload) =>
    fetch(BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    }).then(handle),

  update: (id, payload) =>
    fetch(`${BASE}/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    }).then(handle),

  claim: (id, claimedBy) =>
    fetch(`${BASE}/${id}/claim`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({ claimedBy }),
    }).then(handle),

  unclaim: (id) =>
    fetch(`${BASE}/${id}/unclaim`, {
      method: "POST",
      headers: {
        ...authHeaders(),
      },
    }).then(handle),

  remove: (id) =>
    fetch(`${BASE}/${id}`, {
      method: "DELETE",
      headers: {
        ...authHeaders(),
      },
    }).then(handle),
};

export const authApi = {
  register: (payload) =>
    fetch(`${AUTH_BASE}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }).then(handle),

  login: (payload) =>
    fetch(`${AUTH_BASE}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }).then(handle),

  me: () =>
    fetch(`${AUTH_BASE}/me`, {
      headers: {
        ...authHeaders(),
      },
    }).then(handle),

  updateProfile: (payload) =>
    fetch(`${AUTH_BASE}/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    }).then(handle),
};

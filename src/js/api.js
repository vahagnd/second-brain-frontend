// The only place that talks to the backend (docs/analytics/API.md), plus the stored token.

const BASE = '/api/v1';
const TOKEN_KEY = 'access_token';

export const token = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(value) {
    localStorage.setItem(TOKEN_KEY, value);
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('refresh_token'); // left over from the old JWT login
    } catch { /* storage unavailable */ }
  },
};

/** Every failed call rejects with this. `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(status, body) {
    super(messageFrom(status, body));
    this.status = status;
    this.body = body;
  }
}

function messageFrom(status, body) {
  if (status === 0) return 'Cannot reach the server. Check your connection and try again.';
  if (typeof body?.detail === 'string') return body.detail;
  if (Array.isArray(body?.detail)) return body.detail.map((d) => d.msg).filter(Boolean).join('; ');
  if (typeof body?.message === 'string') return body.message;
  return `Something went wrong (${status}).`;
}

let redirecting = false;

/**
 * Sends one request. Never retries.
 * auth: send the token (default true).
 * own401: the caller handles a 401 itself (wrong password), so it does not end the session.
 */
async function request(method, path, { body, query, auth = true, own401 = false } = {}) {
  let url = BASE + path;
  if (query) {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value != null && value !== '') qs.set(key, String(value));
    }
    const search = qs.toString();
    if (search) url += `?${search}`;
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const stored = token.get();
  if (auth && stored) headers.Authorization = `Bearer ${stored}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, null);
  }

  const data = await readBody(res);
  if (res.ok) return data;

  // An expired or revoked token: drop it and go to sign-in, once.
  if (res.status === 401 && auth && !own401 && token.get()) {
    token.clear();
    if (!redirecting) {
      redirecting = true;
      location.replace('/login');
    }
  }
  throw new ApiError(res.status, data);
}

async function readBody(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return { detail: text }; }
}

export const api = {
  // System
  health: () => request('GET', '/health', { auth: false }),
  version: () => request('GET', '/version', { auth: false }),

  // Auth
  signup: (username, password) => request('POST', '/auth/signup', { body: { username, password }, auth: false }),
  login: (username, password) => request('POST', '/auth/login', { body: { username, password }, auth: false }),
  logout: () => request('POST', '/auth/logout'),

  // Current user
  me: () => request('GET', '/users/me'),
  renameMe: (newUsername) => request('PATCH', '/users/me', { body: { new_username: newUsername } }),
  changeMyPassword: (currentPassword, newPassword) => request('PATCH', '/users/me/password', {
    body: { current_password: currentPassword, new_password: newPassword },
    own401: true,
  }),
  sendFeedback: (text) => request('POST', '/users/feedback', { body: { text } }),

  // Notes
  listNotes: (params) => request('GET', '/notes', { query: params }),
  createNote: (content) => request('POST', '/notes', { body: { content } }),
  getNote: (id) => request('GET', `/notes/${encodeURIComponent(id)}`),
  deleteNote: (id) => request('DELETE', `/notes/${encodeURIComponent(id)}`),

  // Admin
  listUsers: () => request('GET', '/admin/users'),
  getUser: (id) => request('GET', `/admin/users/${encodeURIComponent(id)}`),
  createUser: (username, password, role) => request('POST', '/admin/users', { body: { username, password, role } }),
  renameUser: (id, newUsername) => request('PATCH', `/admin/users/${encodeURIComponent(id)}`, {
    body: { new_username: newUsername },
  }),
  setUserPassword: (id, newPassword) => request('PATCH', `/admin/users/${encodeURIComponent(id)}/password`, {
    body: { new_password: newPassword },
  }),
  setUserRole: (id, role) => request('PATCH', `/admin/users/${encodeURIComponent(id)}/role`, { body: { role } }),
  deleteUser: (id) => request('DELETE', `/admin/users/${encodeURIComponent(id)}`),
  listFeedback: () => request('GET', '/admin/feedback'),
  deleteFeedback: (id) => request('DELETE', `/admin/feedback/${encodeURIComponent(id)}`),
};

/** This frontend's version, written into /version.json by nginx when the container starts. */
export async function frontendVersion() {
  try {
    const res = await fetch('/version.json', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    const data = await res.json();
    return data.version || 'dev';
  } catch {
    return 'dev';
  }
}

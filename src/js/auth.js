// Page guards and sign-out. The token itself lives in api.js.

import { api, token } from './api.js';
import { el, setChildren, notice } from './dom.js';

const never = () => new Promise(() => {});
let mePromise = null;

/** GET /users/me, once per page load. A failed load is not kept. */
export function currentUser() {
  if (!mePromise) {
    mePromise = api.me().catch((err) => {
      mePromise = null;
      throw err;
    });
  }
  return mePromise;
}

/** Replaces the cached user after a username change. */
export function setCurrentUser(user) {
  mePromise = Promise.resolve(user);
}

/**
 * For signed-in pages. Without a token: go to /login. If /users/me fails for another reason
 * (server down), show a message in <main> instead of the page. Resolves with the user.
 */
export async function requireUser() {
  if (!token.get()) {
    location.replace('/login');
    return never();
  }
  try {
    return await currentUser();
  } catch (err) {
    if (err.status === 401) return never(); // api.js is already redirecting to /login
    showLoadError(err);
    return never();
  }
}

/** Like requireUser, but anyone who is not an admin goes to /notes. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== 'admin') {
    location.replace('/notes');
    return never();
  }
  return user;
}

/** Ends this session on the backend (best effort), forgets the token and goes to /login. */
export async function signOut() {
  try { await api.logout(); } catch { /* the token is dropped locally either way */ }
  token.clear();
  location.replace('/login');
}

function showLoadError(err) {
  const main = document.querySelector('main');
  if (!main) return;
  setChildren(main, el('div', { class: 'console' },
    notice('error',
      el('p', {}, el('b', {}, 'Could not load your account. '), err.message),
      el('button', { class: 'ui-btn ui-btn--ghost ui-btn--sm', type: 'button', onclick: () => location.reload() }, 'Try again'),
    )));
}

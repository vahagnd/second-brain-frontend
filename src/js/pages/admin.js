// /admin — Users and Feedback sections (#users, #feedback). Each is a card with a search box in its
// title bar, a table, and a footer with the last action's status and the row count. Edits use dialogs;
// nothing navigates away. Feedback loads the first time it is opened.

import { api } from '../api.js';
import { requireAdmin } from '../auth.js';
import { card, consolePage, statusLine } from '../console.js';
import { confirmDialog, formDialog } from '../dialog.js';
import { el, icon, setChildren, formatDateTime, notice } from '../dom.js';
import { mountTopbar } from '../topbar.js';

const me = await requireAdmin();
mountTopbar(me, 'admin');

const ROLES = [['user', 'User'], ['admin', 'Administrator']];
const ROLE_NAMES = Object.fromEntries(ROLES);

let users = [];
let feedback = [];
let feedbackLoaded = false;

/** A table cell that shows its column name on phones, where rows stack into cards. */
const td = (label, content, cls) => el('td', { 'data-label': label, class: cls }, content);
const rowButton = (text, onclick, cls = '') => el('button', { class: `ui-btn ui-btn--ghost ui-btn--sm ${cls}`, type: 'button', onclick }, text);
const searchBox = (placeholder, oninput) => el('div', { class: 'card-search' },
  icon('search'),
  el('input', { class: 'input input--sm', type: 'search', placeholder, 'aria-label': placeholder, oninput }));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function showLoadError(target, what, retry, err) {
  setChildren(target, el('div', { class: 'card-message' }, notice('error',
    el('p', {}, el('b', {}, `Could not load ${what}. `), err.message),
    el('div', { class: 'ui-row' }, rowButton('Try again', retry)),
  )));
}

function table(headers, rows) {
  return el('div', { class: 'table-wrap' }, el('table', { class: 'table stack-table' },
    el('thead', {}, el('tr', {}, headers.map((h) => el('th', { class: h.cls }, h.label ?? el('span', { class: 'sr-only' }, h.sr))))),
    el('tbody', {}, rows)));
}

// ---- Users ------------------------------------------------------------------

let userQuery = '';
const usersBody = el('div', {}, el('p', { class: 'card-message' }, 'Loading…'));
const usersStatus = statusLine();
const usersCount = el('span', { class: 'card-count' });

const usersCard = card({
  title: 'Users',
  desc: 'Accounts that can sign in to Second Brain.',
  tools: [
    searchBox('Search users', (e) => { userQuery = e.target.value.trim().toLowerCase(); renderUsers(); }),
    el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'button', onclick: createUser }, 'New user'),
  ],
  body: usersBody,
  flush: true,
  foot: [usersStatus.node, usersCount],
});

async function loadUsers() {
  try {
    const data = await api.listUsers();
    users = data.items ?? [];
    view.setCount('users', users.length);
    renderUsers();
    if (feedbackLoaded) renderFeedback(); // refresh usernames in the From column
  } catch (err) {
    showLoadError(usersBody, 'users', loadUsers, err);
  }
}

function renderUsers() {
  const shown = users.filter((u) => !userQuery
    || u.username.toLowerCase().includes(userQuery) || `#${u.id}` === userQuery || String(u.id) === userQuery);
  usersCount.textContent = userQuery ? `${shown.length} of ${plural(users.length, 'user')}` : plural(users.length, 'user');
  if (!shown.length) {
    setChildren(usersBody, el('p', { class: 'card-message' }, userQuery ? 'No users match this search.' : 'No users.'));
    return;
  }
  setChildren(usersBody, table(
    [{ label: 'ID', cls: 'col-id' }, { label: 'Username' }, { label: 'Role' }, { sr: 'Actions' }],
    shown.map((u) => el('tr', {},
      td('ID', `#${u.id}`, 'num col-id'),
      td('Username', el('span', { class: 'user-cell' },
        el('span', { class: 'avatar avatar--sm', 'aria-hidden': 'true' }, u.username.charAt(0).toUpperCase()),
        el('span', {}, u.username),
        u.id === me.id ? el('span', { class: 'ui-tag' }, 'You') : null)),
      td('Role', ROLE_NAMES[u.role] ?? u.role, 'muted'),
      td('', [
        rowButton('Rename', () => renameUser(u)),
        u.id === me.id ? null : rowButton('Change role', () => changeRole(u)),
        rowButton('Reset password', () => resetPassword(u)),
        rowButton('Delete', () => deleteUser(u), 'btn-quiet'),
      ], 'actions'),
    )),
  ));
}

async function createUser() {
  let created = null;
  const done = await formDialog({
    title: 'New user',
    fields: [
      { name: 'username', label: 'Username' },
      { name: 'password', label: 'Password', type: 'password', autocomplete: 'new-password' },
      { name: 'role', label: 'Role', options: ROLES, value: 'user' },
    ],
    submitLabel: 'Create user',
    busyLabel: 'Creating…',
    action: async ({ username, password, role }) => {
      try {
        created = await api.createUser(username, password, role);
      } catch (err) {
        throw err.status === 409 ? new Error('That username is already taken.') : err;
      }
    },
  });
  if (done) {
    usersStatus.set('ok', `User “${created.username}” created.`);
    loadUsers();
  }
}

async function renameUser(u) {
  const done = await formDialog({
    title: `Rename ${u.username}`,
    fields: [{ name: 'username', label: 'New username', value: u.username }],
    action: async ({ username }) => {
      try {
        await api.renameUser(u.id, username);
      } catch (err) {
        throw err.status === 409 ? new Error('That username is already taken.') : err;
      }
    },
  });
  if (done) {
    usersStatus.set('ok', 'Username changed.');
    loadUsers();
  }
}

// Not offered on your own row: the backend refuses it (409), so there is always an admin left.
async function changeRole(u) {
  let newRole = u.role;
  const done = await formDialog({
    title: `Change role for ${u.username}`,
    message: 'If the role changes, all of their sessions are signed out and they must sign in again.',
    fields: [{ name: 'role', label: 'Role', options: ROLES, value: u.role }],
    submitLabel: 'Change role',
    busyLabel: 'Changing…',
    action: async ({ role }) => {
      newRole = role;
      if (role !== u.role) await api.setUserRole(u.id, role);
    },
  });
  if (!done) return;
  if (newRole === u.role) {
    usersStatus.set('ok', `${u.username} is already ${roleLabel(newRole)}. Nothing changed.`);
    return;
  }
  usersStatus.set('ok', `${u.username} is now ${roleLabel(newRole)}. All of their sessions were signed out.`);
  loadUsers();
}

const roleLabel = (role) => (role === 'admin' ? 'an Administrator' : 'a User');

async function resetPassword(u) {
  const done = await formDialog({
    title: `Reset password for ${u.username}`,
    fields: [{ name: 'password', label: 'New password', type: 'password', autocomplete: 'new-password' }],
    submitLabel: 'Reset password',
    busyLabel: 'Resetting…',
    action: ({ password }) => api.setUserPassword(u.id, password),
  });
  // Resetting your own password here ends this session too: the next request sends you to /login.
  if (done) usersStatus.set('ok', `Password reset for ${u.username}. All of their sessions were signed out.`);
}

async function deleteUser(u) {
  const done = await confirmDialog({
    title: `Delete ${u.username}?`,
    message: u.id === me.id
      ? 'This is your own account. You will lose access immediately. This cannot be undone.'
      : 'The account will be removed permanently. This cannot be undone.',
    action: () => api.deleteUser(u.id),
  });
  if (done) {
    usersStatus.set('ok', `User ${u.username} deleted.`);
    loadUsers();
  }
}

// ---- Feedback ---------------------------------------------------------------

let feedbackQuery = '';
const feedbackBody = el('div', {}, el('p', { class: 'card-message' }, 'Loading…'));
const feedbackStatus = statusLine();
const feedbackCount = el('span', { class: 'card-count' });

const feedbackCard = card({
  title: 'Feedback',
  desc: 'Messages sent from the Profile page.',
  tools: searchBox('Search feedback', (e) => { feedbackQuery = e.target.value.trim().toLowerCase(); renderFeedback(); }),
  body: feedbackBody,
  flush: true,
  foot: [feedbackStatus.node, feedbackCount],
});

function sender(userId) {
  const u = users.find((x) => x.id === userId);
  return u ? `${u.username} (#${userId})` : `user ${userId}`;
}

async function loadFeedback() {
  try {
    const data = await api.listFeedback();
    feedback = data.items ?? [];
    view.setCount('feedback', feedback.length);
    renderFeedback();
  } catch (err) {
    showLoadError(feedbackBody, 'feedback', loadFeedback, err);
  }
}

function renderFeedback() {
  const shown = feedback.filter((f) => !feedbackQuery
    || f.text.toLowerCase().includes(feedbackQuery) || sender(f.user_id).toLowerCase().includes(feedbackQuery));
  feedbackCount.textContent = feedbackQuery
    ? `${shown.length} of ${plural(feedback.length, 'message')}`
    : plural(feedback.length, 'message');
  if (!shown.length) {
    setChildren(feedbackBody, el('p', { class: 'card-message' }, feedbackQuery ? 'No feedback matches this search.' : 'No feedback yet.'));
    return;
  }
  setChildren(feedbackBody, table(
    [{ label: 'ID', cls: 'col-id' }, { label: 'From' }, { label: 'Message' }, { label: 'Submitted' }, { label: 'Updated' }, { sr: 'Actions' }],
    shown.map((f) => el('tr', {},
      td('ID', `#${f.id}`, 'num col-id'),
      td('From', sender(f.user_id), 'nowrap'),
      td('Message', f.text, 'text'),
      td('Submitted', formatDateTime(f.created_at), 'num'),
      td('Updated', formatDateTime(f.updated_at), 'num'),
      td('', rowButton('Delete', () => deleteFeedback(f), 'btn-quiet'), 'actions'),
    )),
  ));
}

async function deleteFeedback(f) {
  const done = await confirmDialog({
    title: 'Delete this feedback?',
    message: `Feedback #${f.id} will be removed permanently. This cannot be undone.`,
    action: () => api.deleteFeedback(f.id),
  });
  if (done) {
    feedbackStatus.set('ok', `Feedback #${f.id} deleted.`);
    loadFeedback();
  }
}

// ---- Page -------------------------------------------------------------------

const view = consolePage({
  crumb: 'Admin console',
  title: 'Administration',
  sub: 'Manage user accounts and review feedback.',
  sections: [
    { id: 'users', label: 'Users', node: usersCard },
    { id: 'feedback', label: 'Feedback', node: feedbackCard },
  ],
  onShow: (id) => {
    if (id === 'feedback' && !feedbackLoaded) {
      feedbackLoaded = true;
      loadFeedback();
    }
  },
});

loadUsers();

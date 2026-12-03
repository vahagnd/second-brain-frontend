// /admin — Users / Feedback switch. All actions happen in place: dialogs for edits and deletes,
// an inline form for new users. Feedback loads the first time it is opened.

import { api } from '../api.js';
import { requireAdmin } from '../auth.js';
import { confirmDialog, formDialog } from '../dialog.js';
import { el, field, notice, seg, select, setChildren, formatDateTime } from '../dom.js';
import { mountTopbar } from '../topbar.js';

const me = await requireAdmin();
mountTopbar(me, 'admin');

const ROLES = [['user', 'User'], ['admin', 'Admin']];

const usersView = el('div');
const feedbackView = el('div', { hidden: true });
let feedbackLoaded = false;

const views = seg([['users', 'Users'], ['feedback', 'Feedback']], 'users', (value) => {
  usersView.hidden = value !== 'users';
  feedbackView.hidden = value !== 'feedback';
  if (value === 'feedback' && !feedbackLoaded) {
    feedbackLoaded = true;
    loadFeedback();
  }
}, 'Show users or feedback');

setChildren(document.querySelector('main'), el('div', { class: 'page' },
  el('div', { class: 'page-head' },
    el('p', { class: 'ui-eyebrow' }, 'Administration'),
    el('h1', { class: 'page-title' }, 'Users and feedback.'),
    el('p', { class: 'page-lead' }, 'Add, rename and remove accounts, and read what people tell you.'),
    views,
  ),
  usersView,
  feedbackView,
));

/** A table cell that shows its column name on phones, where rows stack into cards. */
const td = (label, content, cls) => el('td', { 'data-label': label, class: cls }, content);
const smallButton = (text, onclick, cls = 'ui-btn--ghost') => el('button', {
  class: `ui-btn ui-btn--sm ${cls}`, type: 'button', onclick,
}, text);

function showLoadError(target, what, retry, err) {
  setChildren(target, el('div', { class: 'panel-body' }, notice('error',
    el('p', {}, el('b', {}, `Could not load ${what}. `), err.message),
    el('div', { class: 'ui-row' }, smallButton('Try again', retry)),
  )));
}

// ---- Users ------------------------------------------------------------------

const createName = el('input', { class: 'input', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
const createPassword = el('input', { class: 'input', type: 'password', autocomplete: 'new-password' });
const createRole = select({ class: 'input' }, ROLES, 'user');
const createButton = el('button', { class: 'ui-btn ui-btn--primary', type: 'submit' }, 'Create user');
const createMsg = el('div', { class: 'msg' });
const createForm = el('form', { class: 'form-stack', novalidate: true },
  el('div', { class: 'inline-form' },
    field('Username', createName),
    field('Password', createPassword),
    field('Role', createRole),
    createButton),
  createMsg,
);
createForm.addEventListener('input', () => setChildren(createMsg));
createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = createName.value.trim();
  const password = createPassword.value;
  if (!username || !password) {
    setChildren(createMsg, notice('error', 'Enter a username and a password.'));
    return;
  }
  setChildren(createMsg);
  createButton.disabled = true;
  createButton.textContent = 'Creating…';
  try {
    const created = await api.createUser(username, password, createRole.querySelector('select').value);
    createForm.reset();
    setChildren(createMsg, notice('ok', `User “${created.username}” created.`));
    loadUsers();
  } catch (err) {
    setChildren(createMsg, notice('error', err.status === 409 ? 'That username is already taken.' : err.message));
  } finally {
    createButton.disabled = false;
    createButton.textContent = 'Create user';
  }
});

const usersMsg = el('div', { class: 'msg' });
const usersBody = el('div');

usersView.append(
  el('section', { class: 'panel' },
    el('div', { class: 'panel-head' },
      el('h2', { class: 'panel-title' }, 'New user'),
      el('p', { class: 'panel-sub' }, 'They can sign in right away with this password.')),
    el('div', { class: 'panel-body' }, createForm)),
  el('section', { class: 'panel' },
    el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title' }, 'All users'), usersMsg),
    usersBody),
);

async function loadUsers() {
  usersBody.setAttribute('aria-busy', 'true');
  try {
    const data = await api.listUsers();
    renderUsers(data.items ?? []);
  } catch (err) {
    showLoadError(usersBody, 'users', loadUsers, err);
  } finally {
    usersBody.removeAttribute('aria-busy');
  }
}

function renderUsers(users) {
  if (!users.length) {
    setChildren(usersBody, el('p', { class: 'table-empty' }, 'No users.'));
    return;
  }
  setChildren(usersBody, el('div', { class: 'table-wrap' }, el('table', { class: 'table stack-table' },
    el('thead', {}, el('tr', {},
      el('th', {}, 'ID'), el('th', {}, 'Username'), el('th', {}, 'Role'), el('th', {}, el('span', { class: 'sr-only' }, 'Actions')))),
    el('tbody', {}, users.map((u) => el('tr', {},
      td('ID', `#${u.id}`, 'num'),
      td('Username', [u.username, u.id === me.id ? el('span', { class: 'ui-note' }, ' (you)') : null]),
      td('Role', el('span', { class: 'ui-tag' }, u.role)),
      td('', [
        smallButton('Rename', () => renameUser(u)),
        smallButton('Password', () => changePassword(u)),
        smallButton('Delete', () => deleteUser(u), 'ui-btn--ghost btn-quiet'),
      ], 'actions'),
    ))),
  )));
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
    setChildren(usersMsg, notice('ok', 'Username changed.'));
    loadUsers();
  }
}

async function changePassword(u) {
  const done = await formDialog({
    title: `New password for ${u.username}`,
    fields: [{ name: 'password', label: 'New password', type: 'password', autocomplete: 'new-password' }],
    submitLabel: 'Change password',
    busyLabel: 'Changing…',
    action: ({ password }) => api.setUserPassword(u.id, password),
  });
  // Changing your own password here ends this session too: the next request sends you to /login.
  if (done) setChildren(usersMsg, notice('ok', `Password changed for ${u.username}. They were signed out everywhere.`));
}

async function deleteUser(u) {
  const done = await confirmDialog({
    title: `Delete ${u.username}?`,
    message: u.id === me.id
      ? 'This is your own account. You will lose access right away. This cannot be undone.'
      : 'Their account will be removed for good. This cannot be undone.',
    action: () => api.deleteUser(u.id),
  });
  if (done) {
    setChildren(usersMsg, notice('ok', `User ${u.username} deleted.`));
    loadUsers();
  }
}

// ---- Feedback ---------------------------------------------------------------

const feedbackMsg = el('div', { class: 'msg' });
const feedbackBody = el('div');
feedbackView.append(el('section', { class: 'panel' },
  el('div', { class: 'panel-head' }, el('h2', { class: 'panel-title' }, 'Feedback'), feedbackMsg),
  feedbackBody,
));

async function loadFeedback() {
  setChildren(feedbackBody, el('p', { class: 'table-empty' }, 'Loading…'));
  try {
    const data = await api.listFeedback();
    renderFeedback(data.items ?? []);
  } catch (err) {
    showLoadError(feedbackBody, 'feedback', loadFeedback, err);
  }
}

function renderFeedback(items) {
  if (!items.length) {
    setChildren(feedbackBody, el('p', { class: 'table-empty' }, 'No feedback yet.'));
    return;
  }
  setChildren(feedbackBody, el('div', { class: 'table-wrap' }, el('table', { class: 'table stack-table' },
    el('thead', {}, el('tr', {},
      el('th', {}, 'ID'), el('th', {}, 'User'), el('th', {}, 'Text'), el('th', {}, 'Created'), el('th', {}, 'Updated'),
      el('th', {}, el('span', { class: 'sr-only' }, 'Actions')))),
    el('tbody', {}, items.map((f) => el('tr', {},
      td('ID', `#${f.id}`, 'num'),
      td('User', `user ${f.user_id}`, 'num'),
      td('Text', f.text, 'text'),
      td('Created', formatDateTime(f.created_at), 'num'),
      td('Updated', formatDateTime(f.updated_at), 'num'),
      td('', smallButton('Delete', () => deleteFeedback(f), 'ui-btn--ghost btn-quiet'), 'actions'),
    ))),
  )));
}

async function deleteFeedback(f) {
  const done = await confirmDialog({
    title: 'Delete this feedback?',
    message: `Feedback #${f.id} will be deleted for good. This cannot be undone.`,
    action: () => api.deleteFeedback(f.id),
  });
  if (done) {
    setChildren(feedbackMsg, notice('ok', `Feedback #${f.id} deleted.`));
    loadFeedback();
  }
}

// ---- Start ------------------------------------------------------------------

loadUsers();

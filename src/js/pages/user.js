// /user — settings page: Account, Password, Feedback. Everything is edited in place, no dialogs.

import { api } from '../api.js';
import { requireUser, setCurrentUser } from '../auth.js';
import { el, field, notice, setChildren } from '../dom.js';
import { mountTopbar } from '../topbar.js';

const user = await requireUser();
const topbar = mountTopbar(user, 'user');

/** A settings row: label column (title + one line) beside the form. */
function setting(title, text, form) {
  return el('section', { class: 'setting' },
    el('div', { class: 'setting-label' }, el('h2', {}, title), el('p', {}, text)),
    form,
  );
}

/** Runs `work` with the button showing `busyLabel`; puts the label back afterwards. */
async function withBusy(button, busyLabel, work) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = busyLabel;
  try {
    return await work();
  } finally {
    button.textContent = label;
    button.disabled = false;
  }
}

// ---- Account ----------------------------------------------------------------

let currentName = user.username;
const nameInput = el('input', { class: 'input', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
nameInput.value = currentName;
const nameSave = el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'submit' }, 'Save');
const nameCancel = el('button', { class: 'ui-btn ui-btn--ghost ui-btn--sm', type: 'button' }, 'Cancel');
const nameMsg = el('div', { class: 'msg' });

function updateNameButtons() {
  const value = nameInput.value.trim();
  nameSave.disabled = !value || value === currentName;
  nameCancel.disabled = nameInput.value === currentName;
}
nameInput.addEventListener('input', () => { setChildren(nameMsg); updateNameButtons(); });
nameCancel.addEventListener('click', () => {
  nameInput.value = currentName;
  setChildren(nameMsg);
  updateNameButtons();
});

const accountForm = el('form', { class: 'form-stack', novalidate: true },
  field('Username', nameInput),
  el('div', { class: 'role-line' }, 'Role', el('span', { class: 'ui-tag' }, user.role)),
  nameMsg,
  el('div', { class: 'form-actions' }, nameSave, nameCancel),
);
accountForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const value = nameInput.value.trim();
  if (!value || value === currentName) return;
  setChildren(nameMsg);
  try {
    const updated = await withBusy(nameSave, 'Saving…', () => api.renameMe(value));
    currentName = updated.username;
    nameInput.value = currentName;
    setCurrentUser(updated);
    topbar.setUser(updated);
    setChildren(nameMsg, notice('ok', 'Username saved.'));
  } catch (err) {
    setChildren(nameMsg, notice('error', err.status === 409 ? 'Username already taken.' : err.message));
  }
  updateNameButtons();
});
updateNameButtons();

// ---- Password ---------------------------------------------------------------

const currentPassword = el('input', { class: 'input', type: 'password', autocomplete: 'current-password' });
const newPassword = el('input', { class: 'input', type: 'password', autocomplete: 'new-password' });
const passwordSave = el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'submit' }, 'Change password');
const passwordMsg = el('div', { class: 'msg' });
const passwordForm = el('form', { class: 'form-stack', novalidate: true },
  field('Current password', currentPassword),
  field('New password', newPassword),
  passwordMsg,
  el('div', { class: 'form-actions' }, passwordSave),
);
passwordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentPassword.value || !newPassword.value) {
    setChildren(passwordMsg, notice('error', 'Fill in both passwords.'));
    return;
  }
  setChildren(passwordMsg);
  try {
    await withBusy(passwordSave, 'Changing…', () => api.changeMyPassword(currentPassword.value, newPassword.value));
    passwordForm.reset();
    setChildren(passwordMsg, notice('ok', 'Password changed. You were signed out on your other devices.'));
  } catch (err) {
    setChildren(passwordMsg, notice('error', err.status === 401 ? 'Current password is incorrect.' : err.message));
  }
});

// ---- Feedback ---------------------------------------------------------------

const feedbackText = el('textarea', { class: 'input', rows: 4, placeholder: 'What works, what does not, what you miss…' });
const feedbackSend = el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'submit' }, 'Send');
const feedbackMsg = el('div', { class: 'msg' });
const feedbackForm = el('form', { class: 'form-stack', novalidate: true },
  field('Your feedback', feedbackText),
  feedbackMsg,
  el('div', { class: 'form-actions' }, feedbackSend),
);
feedbackText.addEventListener('input', () => setChildren(feedbackMsg));
feedbackForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = feedbackText.value.trim();
  if (!text) {
    setChildren(feedbackMsg, notice('error', 'Write something first.'));
    return;
  }
  setChildren(feedbackMsg);
  try {
    await withBusy(feedbackSend, 'Sending…', () => api.sendFeedback(text));
    feedbackText.value = '';
    setChildren(feedbackMsg, notice('ok', 'Feedback sent. Thank you.'));
  } catch (err) {
    setChildren(feedbackMsg, notice('error', err.message));
  }
});

// ---- Page -------------------------------------------------------------------

setChildren(document.querySelector('main'), el('div', { class: 'page' },
  el('div', { class: 'page-head' },
    el('p', { class: 'ui-eyebrow' }, 'Profile'),
    el('h1', { class: 'page-title' }, 'Your account.'),
    el('p', { class: 'page-lead' }, 'Change your username or password, or tell us what you think.'),
  ),
  el('div', { class: 'panel' },
    setting('Account', 'The name you sign in with.', accountForm),
    setting('Password', 'Changing it signs you out everywhere else.', passwordForm),
    setting('Feedback', 'Goes straight to the people who run Second Brain.', feedbackForm),
  ),
));

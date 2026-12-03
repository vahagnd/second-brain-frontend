// /user — account settings: Account, Password, Feedback. One section at a time (#account, #password,
// #feedback), each a card whose footer holds its status and buttons. No dialogs.

import { api } from '../api.js';
import { requireUser, setCurrentUser } from '../auth.js';
import { card, consolePage, footer, formRow, statusLine } from '../console.js';
import { el } from '../dom.js';
import { mountTopbar } from '../topbar.js';

const user = await requireUser();
const topbar = mountTopbar(user, 'user');

const ROLE_NAMES = { admin: 'Administrator', user: 'User' };

/** Runs `work` with the button disabled and showing `busyLabel`; puts it back afterwards. */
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

const button = (text, cls, type = 'button') => el('button', { class: `ui-btn ui-btn--sm ${cls}`, type }, text);

// ---- Account ----------------------------------------------------------------

let currentName = user.username;
const nameInput = el('input', { class: 'input', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
nameInput.value = currentName;
const nameSave = button('Save changes', 'ui-btn--primary', 'submit');
const nameCancel = button('Cancel', 'ui-btn--ghost');
const accountStatus = statusLine();

function updateNameButtons() {
  const value = nameInput.value.trim();
  nameSave.disabled = !value || value === currentName;
  nameCancel.disabled = nameInput.value === currentName;
}
nameInput.addEventListener('input', () => { accountStatus.set(); updateNameButtons(); });
nameCancel.addEventListener('click', () => {
  nameInput.value = currentName;
  accountStatus.set();
  updateNameButtons();
});

const accountForm = el('form', { novalidate: true },
  card({
    title: 'Account',
    desc: 'Your sign-in name and access level.',
    body: [
      formRow('Username', nameInput, 'Used to sign in.'),
      formRow('Role', el('span', { class: 'form-row-value' }, ROLE_NAMES[user.role] ?? user.role)),
      formRow('User ID', el('span', { class: 'form-row-value ui-mono' }, `#${user.id}`)),
    ],
    foot: footer(accountStatus, nameCancel, nameSave),
  }),
);
accountForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const value = nameInput.value.trim();
  if (!value || value === currentName) return;
  accountStatus.set();
  try {
    const updated = await withBusy(nameSave, 'Saving…', () => api.renameMe(value));
    currentName = updated.username;
    nameInput.value = currentName;
    setCurrentUser(updated);
    topbar.setUser(updated);
    accountStatus.set('ok', 'Username updated.');
  } catch (err) {
    accountStatus.set('error', err.status === 409 ? 'Username already taken.' : err.message);
  }
  updateNameButtons();
});
updateNameButtons();

// ---- Security ---------------------------------------------------------------

const currentPassword = el('input', { class: 'input', type: 'password', autocomplete: 'current-password' });
const newPassword = el('input', { class: 'input', type: 'password', autocomplete: 'new-password' });
const confirmPassword = el('input', { class: 'input', type: 'password', autocomplete: 'new-password' });
const passwordSave = button('Update password', 'ui-btn--primary', 'submit');
const securityStatus = statusLine('Other sessions are signed out after a change.');

const securityForm = el('form', { novalidate: true },
  card({
    title: 'Password',
    desc: 'Change the password for this account.',
    body: [
      formRow('Current password', currentPassword),
      formRow('New password', newPassword),
      formRow('Confirm new password', confirmPassword),
    ],
    foot: footer(securityStatus, passwordSave),
  }),
);
securityForm.addEventListener('input', () => securityStatus.set());
securityForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentPassword.value || !newPassword.value || !confirmPassword.value) {
    securityStatus.set('error', 'Fill in all three fields.');
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    securityStatus.set('error', 'The new passwords do not match.');
    confirmPassword.focus();
    return;
  }
  securityStatus.set();
  try {
    await withBusy(passwordSave, 'Updating…', () => api.changeMyPassword(currentPassword.value, newPassword.value));
    securityForm.reset();
    securityStatus.set('ok', 'Password changed. You were signed out on your other devices.');
  } catch (err) {
    securityStatus.set('error', err.status === 401 ? 'Current password is incorrect.' : err.message);
  }
});

// ---- Feedback ---------------------------------------------------------------

const feedbackText = el('textarea', { class: 'input', rows: 5 });
const feedbackSend = button('Submit feedback', 'ui-btn--primary', 'submit');
const feedbackStatus = statusLine('Visible to administrators only.');

const feedbackForm = el('form', { novalidate: true },
  card({
    title: 'Feedback',
    desc: 'Report a problem or suggest an improvement.',
    body: formRow('Message', feedbackText),
    foot: footer(feedbackStatus, feedbackSend),
  }),
);
feedbackText.addEventListener('input', () => feedbackStatus.set());
feedbackForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = feedbackText.value.trim();
  if (!text) {
    feedbackStatus.set('error', 'Enter a message first.');
    return;
  }
  feedbackStatus.set();
  try {
    await withBusy(feedbackSend, 'Submitting…', () => api.sendFeedback(text));
    feedbackText.value = '';
    feedbackStatus.set('ok', 'Feedback submitted.');
  } catch (err) {
    feedbackStatus.set('error', err.message);
  }
});

// ---- Page -------------------------------------------------------------------

consolePage({
  crumb: 'Settings',
  title: 'Profile',
  sub: 'Manage your account, password and feedback.',
  sections: [
    { id: 'account', label: 'Account', node: accountForm },
    { id: 'password', label: 'Password', node: securityForm },
    { id: 'feedback', label: 'Feedback', node: feedbackForm },
  ],
});

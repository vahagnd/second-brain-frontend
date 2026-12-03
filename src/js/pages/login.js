// /login — one card with a Sign in / Sign up switch. Sign-up creates the account, then signs in.

import { api, token, frontendVersion } from '../api.js';
import { el, brandMark, field, notice, seg, setChildren } from '../dom.js';
import { themeButton } from '../theme.js';

if (token.get()) location.replace('/notes');

const TEXT = {
  signin: { title: 'Welcome back.', lead: 'Sign in to your notes.', submit: 'Sign in', busy: 'Signing in…' },
  signup: { title: 'Create your account.', lead: 'Pick a username and a password.', submit: 'Create account', busy: 'Creating…' },
};

let mode = 'signin';
let busy = false;

const title = el('h1', { class: 'auth-title' });
const lead = el('p', { class: 'auth-lead' });
const username = el('input', {
  class: 'input', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true,
});
const password = el('input', { class: 'input', name: 'password', type: 'password', required: true });
const submit = el('button', { class: 'ui-btn ui-btn--primary btn-block', type: 'submit' });
const msg = el('div', { class: 'msg' });

const form = el('form', { class: 'form-stack', novalidate: true },
  field('Username', username),
  field('Password', password),
  msg,
  submit,
);

const switcher = seg([['signin', 'Sign in'], ['signup', 'Sign up']], mode, (value) => {
  mode = value;
  setChildren(msg);
  render();
}, 'Sign in or sign up');

const version = el('p', { class: 'ui-note auth-foot' }, 'Second Brain');

setChildren(document.querySelector('main'),
  el('div', { class: 'auth-card' },
    el('div', { class: 'ui-brand' }, brandMark(), 'Second Brain'),
    title, lead, switcher, form),
  version,
);
document.querySelector('[data-theme-slot]').append(themeButton());

function render() {
  const t = TEXT[mode];
  title.textContent = t.title;
  lead.textContent = t.lead;
  submit.textContent = busy ? t.busy : t.submit;
  submit.disabled = busy;
  password.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  document.title = `${mode === 'signup' ? 'Sign up' : 'Sign in'} · Second Brain`;
}
render();
username.focus();

frontendVersion().then((v) => { version.textContent = `Second Brain · ${v}`; });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const name = username.value.trim();
  const pass = password.value;
  if (!name || !pass) {
    setChildren(msg, notice('error', 'Enter a username and a password.'));
    (name ? password : username).focus();
    return;
  }

  busy = true;
  setChildren(msg);
  render();
  let created = false;
  try {
    if (mode === 'signup') {
      await api.signup(name, pass);
      created = true;
      setChildren(msg, notice('ok', el('p', {}, el('b', {}, 'Account created. '), 'Signing you in…')));
    }
    const result = await api.login(name, pass);
    token.set(result.access_token);
    location.replace('/notes');
  } catch (err) {
    busy = false;
    if (created) mode = 'signin'; // the account exists now; only the sign-in failed
    switcher.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (mode === 'signin'))));
    render();
    let text = err.message;
    if (err.status === 401) text = 'Wrong username or password.';
    else if (err.status === 409) text = 'That username is already taken.';
    setChildren(msg, notice('error', text));
  }
});

// Light / dark. The inline script in each page's <head> sets data-theme before the first paint;
// this module switches it, saves the choice under `theme`, and follows the OS until a choice is saved.

import { el, icon, setChildren } from './dom.js';

const KEY = 'theme';
const root = document.documentElement;
const listeners = new Set();

function saved() {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function currentTheme() {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

function apply(theme) {
  root.dataset.theme = theme;
  listeners.forEach((fn) => fn(theme));
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(KEY, next); } catch { /* still switch for this page */ }
  apply(next);
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (!saved()) apply(e.matches ? 'dark' : 'light');
});

/** The sun / moon icon button. */
export function themeButton() {
  const button = el('button', { class: 'ui-iconbtn', type: 'button', onclick: toggleTheme });
  const render = (theme) => {
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', label);
    button.title = label;
    setChildren(button, icon(theme === 'dark' ? 'sun' : 'moon'));
  };
  render(currentTheme());
  listeners.add(render);
  return button;
}

/** A "Dark mode" menu row with an on/off switch, for the account menu. */
export function themeMenuItem() {
  const item = el('button', { class: 'menu-item', type: 'button', role: 'switch', onclick: toggleTheme },
    el('span', {}, 'Dark mode'),
    el('span', { class: 'switch', 'aria-hidden': 'true' }));
  const render = (theme) => item.setAttribute('aria-checked', String(theme === 'dark'));
  render(currentTheme());
  listeners.add(render);
  return item;
}

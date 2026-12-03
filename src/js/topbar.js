// The top bar of every signed-in page: brand, page links and the account menu (with the dark mode switch).

import { api, frontendVersion } from './api.js';
import { signOut } from './auth.js';
import { el, icon, brandMark, setChildren } from './dom.js';
import { themeMenuItem } from './theme.js';

/**
 * Renders the bar into <header data-topbar>. `current` is 'notes' | 'admin' | 'user'.
 * Returns { setUser(user) } to refresh the account button after a username change.
 */
export function mountTopbar(user, current) {
  const header = document.querySelector('[data-topbar]');
  header.classList.add('topbar');

  const links = [['notes', '/notes', 'Notes']];
  if (user.role === 'admin') links.push(['admin', '/admin', 'Admin']);
  const navLink = (key, href, text, cls) => el('a', {
    class: cls, href, 'aria-current': key === current ? 'page' : null,
  }, text);

  // Account menu
  const accountLabel = el('span', { class: 'account-name' });
  const avatar = el('span', { class: 'avatar', 'aria-hidden': 'true' });
  const accountButton = el('button', {
    class: 'account-btn', type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-controls': 'account-menu',
  }, avatar, accountLabel, icon('chevron'));

  const aboutBody = el('dl', { class: 'about', hidden: true });
  const aboutButton = el('button', {
    class: 'menu-item', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'about-versions',
  }, 'About', icon('chevron'));
  aboutBody.id = 'about-versions';
  let versionsLoaded = false;
  aboutButton.addEventListener('click', () => {
    const open = aboutBody.hidden;
    aboutBody.hidden = !open;
    aboutButton.setAttribute('aria-expanded', String(open));
    if (open && !versionsLoaded) {
      versionsLoaded = true;
      loadVersions(aboutBody);
    }
  });

  const menu = el('div', { class: 'menu', id: 'account-menu', hidden: true },
    el('div', { class: 'menu-nav' }, links.map(([key, href, text]) => navLink(key, href, text, 'menu-item'))),
    navLink('user', '/user', 'Profile', 'menu-item'),
    themeMenuItem(),
    aboutButton,
    aboutBody,
    el('div', { class: 'menu-sep', role: 'separator' }),
    el('button', { class: 'menu-item', type: 'button', onclick: signOut }, 'Sign out'),
  );

  const setOpen = (open) => {
    menu.hidden = !open;
    accountButton.setAttribute('aria-expanded', String(open));
  };
  accountButton.addEventListener('click', () => setOpen(menu.hidden));
  const account = el('div', { class: 'account' }, accountButton, menu);

  // composedPath() is taken when the click happens, so a menu row that re-renders itself on click
  // (Dark mode / Light mode) still counts as inside the menu.
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !e.composedPath().includes(account)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      accountButton.focus();
    }
  });

  setChildren(header, el('div', { class: 'topbar-in' },
    el('a', { class: 'ui-brand', href: '/notes' }, brandMark(), 'Second Brain'),
    el('nav', { class: 'topnav', 'aria-label': 'Main' }, links.map(([key, href, text]) => navLink(key, href, text))),
    el('div', { class: 'topbar-end' }, account),
  ));

  // Frosted once the page scrolls under the bar.
  const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 4);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setUser = (u) => {
    avatar.textContent = (u.username || '?').charAt(0).toUpperCase();
    accountLabel.textContent = u.username;
    accountButton.setAttribute('aria-label', `Account: ${u.username}`);
  };
  setUser(user);
  return { setUser };
}

async function loadVersions(target) {
  const row = (label, value) => [el('dt', {}, label), el('dd', {}, value)];
  setChildren(target, row('Frontend', '…'), row('Backend', '…'));
  const [frontend, backend] = await Promise.all([
    frontendVersion(),
    api.version().then((v) => v.version).catch(() => 'unavailable'),
  ]);
  setChildren(target, row('Frontend', frontend), row('Backend', backend));
}

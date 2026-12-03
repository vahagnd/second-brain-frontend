// Layout for settings-style pages (Profile, Administration): a compact header, a section menu on the
// left and one section shown at a time, chosen by the URL hash (#account, #users, …).

import { el, setChildren } from './dom.js';

/**
 * Renders the page into <main>.
 * sections: [{ id, label, node }]. onShow(id) runs every time a section is shown.
 * Returns { setCount(id, n) } to show a number next to a menu item.
 */
export function consolePage({ crumb, title, sub, sections, onShow }) {
  const links = new Map();
  const nav = el('nav', { class: 'console-nav', 'aria-label': `${title} sections` });
  for (const s of sections) {
    const count = el('span', { class: 'nav-count' });
    const link = el('a', { href: `#${s.id}` }, el('span', {}, s.label), count);
    links.set(s.id, { link, count });
    nav.append(link);
  }

  setChildren(document.querySelector('main'), el('div', { class: 'console' },
    el('header', { class: 'console-head' },
      el('p', { class: 'console-crumb' }, crumb),
      el('h1', { class: 'console-title' }, title),
      sub ? el('p', { class: 'console-sub' }, sub) : null),
    el('div', { class: 'console-grid' }, nav, el('div', { class: 'console-main' }, sections.map((s) => s.node))),
  ));

  let current = null;
  const show = () => {
    const wanted = location.hash.slice(1);
    const id = sections.some((s) => s.id === wanted) ? wanted : sections[0].id;
    if (id === current) return;
    current = id;
    for (const s of sections) {
      s.node.hidden = s.id !== id;
      if (s.id === id) links.get(s.id).link.setAttribute('aria-current', 'page');
      else links.get(s.id).link.removeAttribute('aria-current');
    }
    onShow?.(id);
  };
  window.addEventListener('hashchange', show);
  show();

  return {
    setCount(id, n) {
      links.get(id).count.textContent = n == null ? '' : String(n);
    },
  };
}

/** A bordered card: title bar (title, description, tools on the right), body, optional footer. */
export function card({ title, desc, tools, body, foot, flush = false }) {
  return el('section', { class: 'card' },
    el('header', { class: 'card-head' },
      el('div', { class: 'card-heading' },
        el('h2', { class: 'card-title' }, title),
        desc ? el('p', { class: 'card-desc' }, desc) : null),
      tools ? el('div', { class: 'card-tools' }, tools) : null),
    el('div', { class: flush ? 'card-body card-body--flush' : 'card-body' }, body),
    foot ? el('footer', { class: 'card-foot' }, foot) : null,
  );
}

/** A labelled row inside a card: label (and hint) on the left, the control or value on the right. */
export function formRow(label, control, hint) {
  const isControl = control instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(control.tagName);
  if (isControl && !control.id) control.id = `r-${Math.random().toString(36).slice(2, 9)}`;
  return el('div', { class: 'form-row' },
    el('div', { class: 'form-row-label' },
      isControl ? el('label', { for: control.id }, label) : el('span', {}, label),
      hint ? el('p', { class: 'form-row-hint' }, hint) : null),
    el('div', { class: 'form-row-control' }, control),
  );
}

/**
 * The status text on the left of a card footer. set('ok' | 'error', text) shows a coloured dot;
 * set(null, text) is a plain note; set() clears it.
 */
export function statusLine(initialNote = '') {
  const node = el('p', { class: 'status', 'aria-live': 'polite' });
  const set = (kind, text = '') => {
    node.className = kind ? `status status--${kind}` : 'status';
    node.textContent = text || (kind ? '' : initialNote);
  };
  set();
  return { node, set };
}

/** Footer content: the status on the left, buttons on the right. */
export function footer(status, ...buttons) {
  return [status.node, el('div', { class: 'card-actions' }, buttons)];
}

// Small DOM helpers. User content only ever goes in as text (el() children, textContent),
// never as HTML, so a note cannot inject markup.

/**
 * Creates an element.
 * attrs: `class`, `dataset`, `on<event>` handlers, booleans (true = present, false/null = absent),
 * anything else as an attribute. Children: nodes or strings (strings become text), nested arrays allowed.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
}

/** Replaces all children of `node`. */
export function setChildren(node, ...children) {
  node.replaceChildren();
  append(node, children);
}

// Our own static icon markup (never user data), 16×16, stroke = currentColor.
const ICONS = {
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>',
  moon: '<path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z"/>',
  chevron: '<path d="m4 6 4 4 4-4"/>',
  back: '<path d="M10 3.5 5.5 8l4.5 4.5"/>',
  prev: '<path d="M10 3.5 5.5 8l4.5 4.5"/>',
  next: '<path d="m6 3.5 4.5 4.5L6 12.5"/>',
  close: '<path d="m4 4 8 8M12 4l-8 8"/>',
  search: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/>',
  trash: '<path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4"/>',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name];
  return svg;
}

/** The "linked dots" app mark on an indigo square. */
export function brandMark() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML =
    '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-opacity=".78">' +
    '<path d="M6.5 7.5 17 6 9 17.5 18 16.5M6.5 7.5 9 17.5M17 6 18 16.5"/></g>' +
    '<g fill="currentColor"><circle cx="6.5" cy="7.5" r="2.6"/><circle cx="17" cy="6" r="2.2"/>' +
    '<circle cx="9" cy="17.5" r="2.2"/><circle cx="18" cy="16.5" r="2.6"/></g>';
  return el('span', { class: 'ui-brand-mark' }, svg);
}

const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat(undefined, {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export function formatDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : dateFmt.format(d);
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : dateTimeFmt.format(d);
}

/** An inline message: kind = 'error' | 'ok' | 'warn' | 'info'. */
export function notice(kind, ...children) {
  return el('div', { class: `notice notice--${kind}`, role: kind === 'error' ? 'alert' : 'status' }, ...children);
}

/** A labelled form field. `input` is the control element. */
export function field(label, input, hint) {
  const id = input.id || (input.id = `f-${Math.random().toString(36).slice(2, 9)}`);
  return el('div', { class: 'field' },
    el('label', { class: 'field-label', for: id }, label),
    input,
    hint ? el('p', { class: 'field-hint' }, hint) : null,
  );
}

/** A <select> wrapped so it gets the custom chevron. */
export function select(attrs, options, value) {
  const control = el('select', { class: 'input', ...attrs },
    options.map(([v, text]) => el('option', { value: v, selected: String(v) === String(value) }, text)));
  return el('span', { class: 'select-wrap' }, control, icon('chevron'));
}

/** A segmented switch; calls onChange(value) when another option is picked. */
export function seg(options, value, onChange, label) {
  const root = el('div', { class: 'ui-seg', role: 'group', 'aria-label': label });
  const render = (current) => {
    setChildren(root, options.map(([v, text]) => el('button', {
      type: 'button',
      'aria-pressed': String(v === current),
      onclick: () => { if (v !== current) { render(v); onChange(v); } },
    }, text)));
  };
  render(value);
  return root;
}

/** True for a plain left click (no modifier keys), i.e. one the page may handle itself. */
export function isPlainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

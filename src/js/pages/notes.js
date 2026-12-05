// /notes and /notes/<id> — the list on the left, the open note on the right.
// Opening a note changes the URL with history.pushState, so the list, search and page stay as they are
// and Back / Forward move between notes.

import { api } from '../api.js';
import { requireUser } from '../auth.js';
import { confirmDialog } from '../dialog.js';
import {
  el, icon, brandMark, setChildren, notice, select, seg, formatDate, formatDateTime, isPlainClick,
} from '../dom.js';
import { mountTopbar } from '../topbar.js';

const SORTS = [
  ['id:desc', 'Newest first'],
  ['id:asc', 'Oldest first'],
  ['updated_at:desc', 'Recently updated'],
  ['content:asc', 'Content A–Z'],
  ['content:desc', 'Content Z–A'],
];
const PAGE_SIZES = [5, 10, 25, 50].map((n) => [n, `${n} per page`]);
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
// Search runs on its own once typing pauses this long. Semantic search is slower on the server, so it waits longer.
const SEARCH_DELAY = { like: 300, semantic: 600 };

const user = await requireUser();
const isAdmin = user.role === 'admin';
mountTopbar(user, 'notes');

const state = {
  search: '',
  searchType: 'like', // 'like' (Keyword) | 'semantic'
  topK: 5,
  sort: 'id:desc',
  page: 1,
  limit: 10,
  openId: null,
};
let ownerNames = null; // admins only: Promise<Map<user id, username>>, loaded once per page
let listSeq = 0; // only the newest list request may render
let noteSeq = 0; // only the newest note request may render

// ---- Layout -----------------------------------------------------------------

const main = document.querySelector('main');
main.classList.add('notes');
const listPane = el('section', { class: 'pane list-pane', 'aria-label': 'Notes' });
const readerPane = el('section', { class: 'pane reader-pane', 'aria-label': 'Open note' });
main.append(listPane, readerPane);

// ---- Write a note -----------------------------------------------------------

const draft = el('textarea', { class: 'input', rows: 3, placeholder: 'Write a note…', 'aria-label': 'New note' });
const saveButton = el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'submit' }, 'Save');
const composeMsg = el('div', { class: 'msg' });
const compose = el('form', { class: 'compose' },
  draft,
  el('div', { class: 'compose-bar' },
    el('span', { class: 'ui-note compose-hint' }, IS_MAC ? '⌘ Enter to save' : 'Ctrl + Enter to save'),
    saveButton),
  composeMsg,
);

let saving = false;
let inConflict = false;

function updateSaveButton() {
  saveButton.disabled = saving || inConflict || !draft.value.trim();
  saveButton.textContent = saving ? 'Saving…' : 'Save';
}

draft.addEventListener('input', updateSaveButton);
draft.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    save(false);
  }
});
compose.addEventListener('submit', (e) => {
  e.preventDefault();
  save(false);
});

/** force: "Save anyway" after the similar-notes warning (sends the same text again). */
async function save(force) {
  const content = draft.value.trim();
  if (!content || saving || (inConflict && !force)) return;
  saving = true;
  updateSaveButton();
  setChildren(composeMsg);
  try {
    const note = await api.createNote(content);
    discardDraft();
    state.page = 1;
    loadList();
    openNote(note.id);
  } catch (err) {
    if (err.status === 409) showConflict(err.body);
    else setChildren(composeMsg, notice('error', el('p', {}, el('b', {}, 'Could not save the note. '), err.message)));
  } finally {
    saving = false;
    updateSaveButton();
  }
}

function showConflict(body) {
  inConflict = true;
  draft.readOnly = true;
  const similar = Array.isArray(body?.similar_notes) ? body.similar_notes : [];
  setChildren(composeMsg, notice('warn',
    el('p', {}, el('b', {}, body?.message || 'A similar note already exists.')),
    similar.length ? el('ul', { class: 'similar' }, similar.map((n) => el('li', {},
      noteLink(n.id, { title: n.content },
        el('span', { class: 'similar-text' }, n.content),
        n.score != null ? el('span', { class: 'similar-score' }, `${formatScore(n.score)} match`) : null),
    ))) : null,
    el('div', { class: 'ui-row' },
      el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'button', onclick: () => save(true) }, 'Save anyway'),
      el('button', { class: 'ui-btn ui-btn--ghost ui-btn--sm', type: 'button', onclick: keepEditing }, 'Keep editing'),
      el('button', { class: 'ui-btn ui-btn--soft ui-btn--sm', type: 'button', onclick: discardDraft }, 'Discard'),
    ),
  ));
  updateSaveButton();
}

function keepEditing() {
  inConflict = false;
  draft.readOnly = false;
  setChildren(composeMsg);
  updateSaveButton();
  draft.focus();
}

function discardDraft() {
  draft.value = '';
  keepEditing();
}

// ---- Search -----------------------------------------------------------------

const searchInput = el('input', {
  class: 'input', type: 'search', placeholder: 'Search notes', 'aria-label': 'Search notes', enterkeyhint: 'search',
});
const topKInput = el('input', {
  class: 'input input--sm', type: 'number', min: 1, max: 100, value: state.topK, inputmode: 'numeric',
  'aria-label': 'Number of results',
});
const topKField = el('label', { class: 'topk-field', hidden: true }, el('span', { class: 'ui-note' }, 'Results'), topKInput);
const clearButton = el('button', { class: 'link-btn', type: 'button', hidden: true, onclick: clearSearch }, 'Clear search');
const typeSwitch = seg([['like', 'Keyword'], ['semantic', 'Semantic']], state.searchType, (value) => {
  state.searchType = value;
  topKField.hidden = value !== 'semantic';
  if (state.search) runSearch();
}, 'Search type');
typeSwitch.classList.add('ui-seg--sm');

const searchForm = el('form', { class: 'search', role: 'search' },
  el('div', { class: 'search-row' }, icon('search'), searchInput),
  el('div', { class: 'search-opts' }, typeSwitch, topKField, clearButton),
);
let searchTimer = 0;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (searchInput.value.trim() !== state.search) runSearch();
  }, SEARCH_DELAY[state.searchType]);
});
searchForm.addEventListener('submit', (e) => { // Enter searches at once
  e.preventDefault();
  runSearch();
});
topKInput.addEventListener('change', () => { if (state.search) runSearch(); });

function runSearch() {
  clearTimeout(searchTimer);
  state.search = searchInput.value.trim();
  const k = Math.round(Number(topKInput.value));
  state.topK = Number.isFinite(k) && k > 0 ? k : 5;
  topKInput.value = state.topK;
  state.page = 1;
  clearButton.hidden = !state.search;
  loadList();
}

function clearSearch() {
  clearTimeout(searchTimer);
  searchInput.value = '';
  state.search = '';
  state.page = 1;
  clearButton.hidden = true;
  loadList();
  searchInput.focus();
}

// ---- List -------------------------------------------------------------------

const countLabel = el('span', { class: 'ui-note list-count' });
const sortSelect = select({ class: 'input input--sm', 'aria-label': 'Sort by' }, SORTS, state.sort);
sortSelect.querySelector('select').addEventListener('change', (e) => {
  state.sort = e.target.value;
  state.page = 1;
  loadList();
});

const noteList = el('ol', { class: 'note-list' });
const listMsg = el('div', { class: 'msg' });

const prevButton = el('button', {
  class: 'ui-iconbtn', type: 'button', 'aria-label': 'Previous page', onclick: () => goToPage(state.page - 1),
}, icon('prev'));
const nextButton = el('button', {
  class: 'ui-iconbtn', type: 'button', 'aria-label': 'Next page', onclick: () => goToPage(state.page + 1),
}, icon('next'));
const pageLabel = el('span', { class: 'pager-label', 'aria-live': 'polite' });
const perPage = select({ class: 'input input--sm', 'aria-label': 'Notes per page' }, PAGE_SIZES, state.limit);
perPage.querySelector('select').addEventListener('change', (e) => {
  state.limit = Number(e.target.value);
  state.page = 1;
  loadList();
});
const pager = el('div', { class: 'pager', hidden: true },
  el('div', { class: 'pager-nav' }, prevButton, pageLabel, nextButton),
  perPage,
);

listPane.append(
  el('div', { class: 'list-top' }, compose, searchForm),
  el('div', { class: 'list-tools' }, countLabel, sortSelect),
  el('div', { class: 'list-body' }, listMsg, noteList),
  pager,
);

function goToPage(page) {
  state.page = page;
  loadList();
  listPane.scrollTop = 0;
}

async function loadList() {
  const seq = ++listSeq;
  listPane.setAttribute('aria-busy', 'true');
  const [sortBy, orderBy] = state.sort.split(':');
  const params = { sort_by: sortBy, order_by: orderBy, page: state.page, limit: state.limit };
  if (state.search) {
    params.search = state.search;
    params.search_type = state.searchType;
    if (state.searchType === 'semantic') params.top_k = state.topK;
  }
  try {
    const [data, names] = await Promise.all([api.listNotes(params), isAdmin ? loadOwnerNames() : null]);
    if (seq !== listSeq) return;
    renderList(data, names);
  } catch (err) {
    if (seq !== listSeq) return;
    setChildren(noteList);
    pager.hidden = true;
    countLabel.textContent = '';
    setChildren(listMsg, notice('error',
      el('p', {}, el('b', {}, 'Could not load notes. '), err.message),
      el('div', { class: 'ui-row' },
        el('button', { class: 'ui-btn ui-btn--ghost ui-btn--sm', type: 'button', onclick: loadList }, 'Try again')),
    ));
  } finally {
    if (seq === listSeq) listPane.removeAttribute('aria-busy');
  }
}

function renderList(data, names) {
  const pages = Math.max(data.pages || 0, 1);
  if (state.page > pages) { // e.g. the last note of the last page was deleted
    state.page = pages;
    loadList();
    return;
  }

  const total = data.total ?? 0;
  countLabel.textContent = state.search
    ? `${total} found`
    : `${total} ${total === 1 ? 'note' : 'notes'}`;

  setChildren(listMsg, data.items.length ? null : el('p', { class: 'list-empty' },
    state.search ? `Nothing matches “${state.search}”.` : 'No notes yet. Write your first one above.'));

  setChildren(noteList, data.items.map((n) => el('li', {},
    noteLink(n.id, { class: 'note-row', 'aria-current': n.id === state.openId ? 'true' : null },
      el('span', { class: 'note-row-text' }, n.content),
      el('span', { class: 'note-row-meta' }, rowMeta(n, names))),
  )));

  pager.hidden = total === 0;
  pageLabel.textContent = `${state.page} / ${pages}`;
  prevButton.disabled = state.page <= 1;
  nextButton.disabled = state.page >= pages;
}

function rowMeta(note, names) {
  const parts = [formatDate(note.created_at), `#${note.id}`];
  if (isAdmin) parts.push(ownerLabel(note.user_id, names));
  if (note.score != null) parts.push(`${formatScore(note.score)} match`);
  return parts.filter(Boolean).join(' · ');
}

function formatScore(score) {
  return Number(score).toFixed(2);
}

function markOpenRow() {
  noteList.querySelectorAll('.note-row').forEach((row) => {
    if (row.dataset.id === String(state.openId)) row.setAttribute('aria-current', 'true');
    else row.removeAttribute('aria-current');
  });
}

/** A link to a note that opens it in the reader without reloading the page. */
function noteLink(id, attrs, ...children) {
  return el('a', {
    ...attrs,
    href: `/notes/${id}`,
    dataset: { id: String(id) },
    onclick: (e) => {
      if (!isPlainClick(e)) return; // let Cmd/Ctrl-click open a new tab
      e.preventDefault();
      openNote(id);
    },
  }, ...children);
}

// ---- Reader -----------------------------------------------------------------

function noteIdFromPath() {
  const match = location.pathname.match(/^\/notes\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

/** Opens a note (or the empty reader with null) and records it in the history. */
function openNote(id) {
  const url = id ? `/notes/${id}` : '/notes';
  if (location.pathname !== url) history.pushState(null, '', url);
  showNote(id);
}

window.addEventListener('popstate', () => showNote(noteIdFromPath()));

const backLink = () => el('a', {
  class: 'link-btn reader-back',
  href: '/notes',
  onclick: (e) => {
    if (!isPlainClick(e)) return;
    e.preventDefault();
    openNote(null);
  },
}, icon('back'), 'All notes');

async function showNote(id) {
  state.openId = id;
  main.dataset.view = id ? 'reader' : 'list';
  markOpenRow();
  const seq = ++noteSeq;

  if (!id) {
    document.title = 'Notes · Second Brain';
    setChildren(readerPane, el('div', { class: 'reader-empty' }, brandMark(), el('p', {}, 'Pick a note to read it.')));
    return;
  }

  document.title = `Note #${id} · Second Brain`;
  readerPane.scrollTop = 0;
  setChildren(readerPane, el('div', { class: 'reader' }, backLink(), el('p', { class: 'ui-note' }, 'Loading…')));
  try {
    const [note, names] = await Promise.all([api.getNote(id), isAdmin ? loadOwnerNames() : null]);
    if (seq !== noteSeq) return;
    renderNote(note, names);
  } catch (err) {
    if (seq !== noteSeq) return;
    const text = err.status === 404 || err.status === 403
      ? 'This note does not exist or was deleted.'
      : `Could not load the note. ${err.message}`;
    setChildren(readerPane, el('div', { class: 'reader' }, backLink(), notice('error', text)));
  }
}

/** Usernames for the Owner line (GET /admin/users). If it fails, the reader shows "user N" instead. */
function loadOwnerNames() {
  if (!ownerNames) {
    ownerNames = api.listUsers()
      .then((data) => new Map((data.items ?? []).map((u) => [u.id, u.username])))
      .catch(() => {
        ownerNames = null;
        return new Map();
      });
  }
  return ownerNames;
}

function ownerLabel(userId, names) {
  const name = names?.get(userId);
  return name ? `${name} (#${userId})` : `user ${userId}`;
}

function renderNote(note, names) {
  const meta = [
    ['Created', formatDateTime(note.created_at)],
    ['Updated', formatDateTime(note.updated_at)],
    ['ID', `#${note.id}`],
  ];
  if (isAdmin) meta.push(['Owner', ownerLabel(note.user_id, names)]);

  setChildren(readerPane, el('article', { class: 'reader' },
    backLink(),
    el('header', { class: 'reader-head' },
      el('h1', { class: 'ui-eyebrow' }, 'Note ', el('b', {}, `#${note.id}`)),
      el('button', {
        class: 'ui-btn ui-btn--ghost ui-btn--sm btn-quiet', type: 'button', onclick: () => deleteNote(note),
      }, icon('trash'), 'Delete'),
    ),
    el('p', { class: 'reader-text' }, note.content),
    el('dl', { class: 'reader-meta' }, meta.map(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, value)))),
  ));
}

async function deleteNote(note) {
  const deleted = await confirmDialog({
    title: 'Delete this note?',
    message: `Note #${note.id} will be deleted for good. This cannot be undone.`,
    action: () => api.deleteNote(note.id),
  });
  if (!deleted) return;
  if (state.openId === note.id) openNote(null);
  loadList();
}

// ---- Start ------------------------------------------------------------------

updateSaveButton();
loadList();
showNote(noteIdFromPath());

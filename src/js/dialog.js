// Modal dialogs on the native <dialog>. The app never uses confirm() or alert().
// Closing: Escape, a click on the backdrop, or the close button; all are blocked while a request runs.
// Failures show inside the dialog, and nothing is re-sent on its own.

import { el, icon, notice, setChildren, field } from './dom.js';

let counter = 0;

function baseDialog(title) {
  const titleId = `dlg-${++counter}`;
  const body = el('div', { class: 'dialog-body' });
  const errorSlot = el('div', { class: 'dialog-error' });
  const actions = el('div', { class: 'dialog-actions' });
  const closeButton = el('button', {
    class: 'ui-iconbtn', type: 'button', 'aria-label': 'Close', onclick: () => close(false),
  }, icon('close'));
  const inner = el('div', { class: 'dialog-in' },
    el('div', { class: 'dialog-head' }, el('h2', { class: 'dialog-title', id: titleId }, title), closeButton),
    body, errorSlot, actions);
  const dialog = el('dialog', { class: 'dialog', 'aria-labelledby': titleId }, inner);

  let busy = false;
  let result = false;
  let resolve;
  const closed = new Promise((r) => { resolve = r; });

  dialog.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog && !busy) close(false); });
  dialog.addEventListener('close', () => { dialog.remove(); resolve(result); });

  function close(value) {
    if (busy && value === false) return;
    result = value;
    dialog.close();
  }

  function setBusy(value) {
    busy = value;
    closeButton.disabled = value;
    dialog.querySelectorAll('.dialog-actions button, .dialog-body input, .dialog-body select, .dialog-body textarea')
      .forEach((node) => { node.disabled = value; });
  }

  function showError(message) {
    setChildren(errorSlot, message ? notice('error', message) : null);
  }

  function open() {
    document.body.append(dialog);
    dialog.showModal();
  }

  return { dialog, body, actions, open, close, setBusy, showError, closed };
}

/**
 * Asks before something destructive. `action` runs on confirm; if it throws, the error shows in the
 * dialog and it stays open. Resolves true when the action succeeded, false when cancelled.
 */
export function confirmDialog({ title, message, confirmLabel = 'Delete', busyLabel = 'Deleting…', danger = true, action }) {
  const d = baseDialog(title);
  d.body.append(el('p', { class: 'dialog-text' }, message));
  const confirm = el('button', {
    class: `ui-btn ui-btn--sm ${danger ? 'btn-danger' : 'ui-btn--primary'}`,
    type: 'button',
    onclick: async () => {
      d.showError('');
      d.setBusy(true);
      confirm.textContent = busyLabel;
      try {
        await action();
        d.setBusy(false);
        d.close(true);
      } catch (err) {
        d.setBusy(false);
        confirm.textContent = confirmLabel;
        d.showError(err.message);
      }
    },
  }, confirmLabel);
  d.actions.append(
    el('button', { class: 'ui-btn ui-btn--ghost ui-btn--sm', type: 'button', onclick: () => d.close(false) }, 'Cancel'),
    confirm,
  );
  d.open();
  confirm.focus();
  return d.closed;
}

/**
 * A small form in a dialog. fields: [{ name, label, type, value, autocomplete, options: [[value, text]] }].
 * Every field is required. `message`, if given, shows above the fields. `action(values)` runs on submit; if it throws, the error shows and the dialog
 * stays open. Resolves true after a successful submit, false when cancelled.
 */
export function formDialog({ title, message, fields, submitLabel = 'Save', busyLabel = 'Saving…', action }) {
  const d = baseDialog(title);
  const controls = {};
  const form = el('form', { class: 'dialog-form', novalidate: true });

  for (const f of fields) {
    let control;
    if (f.options) {
      control = el('select', { class: 'input', name: f.name },
        f.options.map(([v, text]) => el('option', { value: v, selected: v === f.value }, text)));
    } else {
      control = el('input', {
        class: 'input', name: f.name, type: f.type || 'text', autocomplete: f.autocomplete || 'off', required: true,
      });
      control.value = f.value ?? '';
    }
    controls[f.name] = control;
    form.append(field(f.label, control));
  }

  const submit = el('button', { class: 'ui-btn ui-btn--primary ui-btn--sm', type: 'submit' }, submitLabel);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = {};
    for (const f of fields) {
      const raw = controls[f.name].value;
      values[f.name] = f.type === 'password' ? raw : raw.trim();
      if (!values[f.name]) {
        d.showError(`${f.label} is required.`);
        controls[f.name].focus();
        return;
      }
    }
    d.showError('');
    d.setBusy(true);
    submit.textContent = busyLabel;
    try {
      await action(values);
      d.setBusy(false);
      d.close(true);
    } catch (err) {
      d.setBusy(false);
      submit.textContent = submitLabel;
      d.showError(err.message);
    }
  });

  if (message) d.body.append(el('p', { class: 'dialog-text' }, message));
  d.body.append(form);
  form.id = `form-${counter}`;
  submit.setAttribute('form', form.id);
  d.actions.append(
    el('button', { class: 'ui-btn ui-btn--ghost ui-btn--sm', type: 'button', onclick: () => d.close(false) }, 'Cancel'),
    submit,
  );
  d.open();
  const first = Object.values(controls)[0];
  first?.focus();
  first?.select?.();
  return d.closed;
}

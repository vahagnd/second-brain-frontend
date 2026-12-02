# FRONTEND_SPEC.md

## Folder Structure

```
src/app/
  auth/
    login/
      login.component.ts|html|css
    auth.guard.ts
    token.service.ts
  notes/
    notes.component.ts|html|css     # list pane + reader outlet
    notes-events.service.ts         # reader → list "notes changed" signal
    note-detail/
      note-detail.component.ts|html|css   # the reader (child route :id)
  user/
    user.component.ts|html|css
  admin/
    admin.component.ts|html|css
    admin.guard.ts
  shared/
    shell/
      shell.component.ts|html|css   # side menu + content outlet for signed-in pages
    dialog/
      dialog.component.ts           # modal on top of the native <dialog>
      confirm-dialog.component.ts   # "Are you sure?" dialog (replaces confirm())
    theme-toggle/
      theme-toggle.component.ts     # light/dark icon button
  core/
    api.service.ts
    auth.interceptor.ts
    current-user.service.ts
    theme.service.ts
  app.routes.ts
  app.component.ts
src/
  index.html          # inline theme script, icons
  styles.css          # only @imports the files below, in this order
  styles/
    fonts.css         # @font-face for the bundled fonts
    tokens.css        # every colour, shadow, radius, motion value (light + dark)
    components.css    # indigo `ui-` classes (trimmed copy of the skill's file)
    app.css           # app-shell classes: page head, panels, fields, menus, notices, dialogs, tables
  assets/fonts/       # Inter (variable) + IBM Plex Mono .woff2, with OFL licences
  favicon.svg | favicon.ico | apple-touch-icon.png
```

---

## Look & Theme

- The UI follows the **indigo product style**: white / near-black surfaces, one indigo accent, Inter for
  text and IBM Plex Mono for small labels (eyebrows, tags, table heads, meta lines), gradient primary
  buttons, frosted ghost buttons, hairline dividers.
- Colours live only in `src/styles/tokens.css`. Page `.css` files hold layout rules only and use the
  tokens and the global classes (`ui-btn`, `ui-seg`, `ui-pill`, `ui-tag`, `panel`, `field`, `input`,
  `select-wrap`, `notice`, `menu-panel`, `dialog`, `table stack-table`, …).
- Signed-in pages render inside `ShellComponent` (side menu on the left, page on the right). Profile and
  Administration use `<div class="app-main">` with a `page-head` (mono eyebrow, title ending in a full
  stop, muted lead) on the grey page background. The notes page fills the whole content area with its
  two panes. Tables use `stack-table` + `data-label` so each row becomes a card on phones.
- Fonts are bundled (`src/assets/fonts/`), nothing is loaded from a font CDN.
- App icon: "linked dots" in white on an indigo rounded square (`favicon.svg`, with `favicon.ico` and
  `apple-touch-icon.png` fallbacks). The same mark is drawn inline next to "Second Brain" in the side menu
  and on the login page.

### Light / dark

- An inline script in `index.html` sets `data-theme="light|dark"` on `<html>` before the first paint, so
  the page never flashes the wrong theme. A saved choice wins; otherwise it follows the OS setting.
- `ThemeService` (`theme` signal, `toggle()`) flips `data-theme` and saves the choice in `localStorage`
  under `theme`. While nothing is saved, it follows OS changes live.
- `ThemeToggleComponent` is the sun/moon icon button, shown at the bottom of the side menu and on the
  login page.

### Dialogs

- `DialogComponent` (`app-dialog`) wraps a native `<dialog>` opened with `showModal()`. The parent binds
  `open` and closes it on `(closed)` (Escape, backdrop click, close button). `dismissible=false` blocks
  closing while a request runs. Content goes in `.dialog-body` and `.dialog-actions`.
- `ConfirmDialogComponent` (`app-confirm-dialog`) asks before deleting (`title`, `confirmLabel`,
  `busyLabel`, `danger`, `busy`; outputs `confirmed` / `cancelled`). The message and any error notice are
  projected. Delete failures are shown inside it; the app never uses `confirm()` or `alert()`.

---

## Side Menu (ShellComponent)

The parent route of every signed-in page (`canActivate` + `canActivateChild`: `AuthGuard`). It renders the
side menu and a `<router-outlet>` for the page.

- **Home link** (logo + "Second Brain") at the top: always goes to `/notes`.
- **Navigation**: **Notes**, plus **Administration** for admins only; the current page is highlighted.
- **Bottom**: the light/dark switch, then the **account button** (initial + username). It opens a menu
  upwards with **Profile** (`/user`), **About** (expands in place to show the frontend version and the
  backend version from `GET /version`, fetched once on first open) and **Sign out**. No role label.
- Menus close on an outside click, on Escape, and on any navigation.
- Below 900px the side menu is a drawer: a 56px top bar with a menu button and the brand opens it over
  the page with a dimmed backdrop; a tap on the backdrop, Escape or any navigation closes it.

---

## Routing

| Path | Component | Guard |
|------|-----------|-------|
| `/login` | `LoginComponent` | redirect to `/notes` if a token is stored |
| `/` (shell) | `ShellComponent`, parent of the rows below | `AuthGuard` (activate + child) |
| `/notes` | `NotesComponent` (list + empty reader) | via shell |
| `/notes/:id` | `NoteDetailComponent`, child of `/notes`, shown in the reader pane | via shell |
| `/user` | `UserComponent` | via shell |
| `/admin` | `AdminComponent` | via shell + `AdminGuard` |
| `` (empty) | redirect to `/notes` | — |
| `**` | redirect to `/notes` | — |

---

## Authentication

The backend issues one opaque token per login (`POST /auth/login` → `{access_token, token_type}`), valid
for 30 days. There is no refresh token. The token is never parsed: role and username come from
`GET /users/me`.

### TokenService

Stores the token in `localStorage` under `access_token`.

```ts
getToken(): string | null
setToken(token: string): void
clearToken(): void       // also removes the legacy `refresh_token` key
isAuthenticated(): boolean  // true when a token is stored; the backend decides if it is valid
```

### CurrentUserService

Caches `GET /users/me` for the current token.

```ts
load(): Observable<UserResponse>  // fetched once per token; a new login or logout fetches again
set(user: UserResponse): void     // replace the cached user after a username change
```

A failed load is not cached.

### AuthInterceptor

- Attaches `Authorization: Bearer <token>` to every request except `/auth/login` and `/auth/signup`
- On a 401: if a token is still stored, call `TokenService.clearToken()` and redirect to `/login`. Only
  the first 401 redirects. The error is rethrown and nothing is re-sent.
- Login, signup and `PATCH /users/me/password` handle their own 401s (wrong credentials, or the wrong
  current password); those do not end the session.

### AuthGuard

- If `TokenService.isAuthenticated()` is false → redirect to `/login`

### AdminGuard

- Loads the user through `CurrentUserService`; if `role` is not `"admin"` (or loading fails) → redirect to
  `/notes`

### Logout

- `POST /auth/logout` deletes only this session's token on the backend; the token is cleared locally
  even if the call fails, then redirect to `/login`

---

## ApiService

Typed wrapper for all endpoints from [API.md](API.md). All methods return `Observable`.
Define interfaces for every request body and response shape.

---

## Login Page Behavior

- One card with a **Sign in / Sign up** switch, username and password; sign-up creates the account and
  then signs in. Errors and the "Account created" message show as inline notices.
- The light/dark switch sits in the top-right corner; the frontend version is shown under the card.

---

## Notes Page Behavior

Two panes, each scrolling on its own: the **list** on the left (about 400px) and the **reader** on the
right. Below 900px only one shows: the list, or the open note with an "All notes" back link.

- On load: fetch notes with default params (newest first)
- **Write a note** box at the top of the list: type and press Save (or Ctrl/Cmd + Enter). On success the
  box clears, the list reloads from page 1 and the new note opens in the reader.
- On `POST /notes` 409 response: a warning under the box shows the message and the `similar_notes` (each
  links to that note, with its score) and offers **Save anyway** (sends the same text again), **Keep
  editing** or **Discard**. The box is locked while the warning shows.
- Search: `search` input, a **Keyword / Semantic** switch (`search_type` `like` / `semantic`), a
  results-count field (`top_k`, semantic only) and a Search button (Enter also searches); "clear" resets it
- **Sort by** select: Newest first (`id desc`, default), Oldest first (`id asc`), Recently updated
  (`updated_at desc`), Content A–Z (`content asc`), Content Z–A (`content desc`). Changing it reloads page 1.
- List rows: the text (up to two lines) and a mono meta line `date · #id` (plus `user N` for admins, and
  "0.93 match" in semantic search). Each row links to `/notes/:id`; the open note is highlighted.
- Pages: previous / next with `page / pages`, and a per-page select (5/10/25/50)
- With no note open, the reader shows "Pick a note to read it."

---

## Note Reader (NoteDetailComponent)

- Child route `/notes/:id` in the reader pane. The component is reused when another note is picked, so it
  follows the `:id` parameter and loads that note.
- Shows `Note #id`, the full text (line breaks kept) and Created / Updated / ID.
- **Delete** asks in a confirm dialog; on success it tells the list to reload (`NotesEvents`) and goes to
  `/notes`. A failure shows inside the dialog.

---

## User Page Behavior

- A settings page: one section per topic with a label column (title + one line) beside its form, and
  hairlines between sections. Everything is edited in place, no dialogs.
- **Account**: username field (Save is enabled only when it changed; Cancel puts it back) and the role
  (read-only). On 409: "Username already taken."
- **Password**: current + new password
- **Feedback**: textarea + Send
- Change password (`PATCH /users/me/password`): on success the user stays signed in, the fields clear and
  the section shows "Password changed. You were signed out on your other devices." (the backend keeps this
  session's token and deletes all others). On 401 it shows "Current password is incorrect."

---

## Admin Page Behavior

- A **Users / Feedback** switch at the top; feedback is loaded the first time it is opened
- Table of all users: id, username, role
- Actions per row: edit username, change password (each in a dialog), delete (confirm dialog)
- Form to create a new user: username, password, role select
- Feedback table: id, user id, text, created, updated, delete (confirm dialog)
- Do not navigate away for these actions — handle inline with dialogs or inline forms
- Changing a user's password deletes all of that user's tokens; when admins change their own password
  here, their next request gets a 401 and they are sent to `/login`

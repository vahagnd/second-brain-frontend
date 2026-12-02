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
    notes.component.ts|html|css
    note-detail/
      note-detail.component.ts|html|css
  user/
    user.component.ts|html|css
  admin/
    admin.component.ts|html|css
    admin.guard.ts
  shared/
    navbar/
      navbar.component.ts|html|css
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
- Signed-in pages use the app-shell layout: `<app-navbar />`, then `<main class="app-main">` with a
  `page-head` (mono eyebrow, title ending in a full stop, muted lead) and `panel`s on the grey page
  background. Tables use `stack-table` + `data-label` so each row becomes a card on phones.
- Fonts are bundled (`src/assets/fonts/`), nothing is loaded from a font CDN.
- App icon: "linked dots" in white on an indigo rounded square (`favicon.svg`, with `favicon.ico` and
  `apple-touch-icon.png` fallbacks). The same mark is drawn inline next to "Second Brain" in the top bar
  and on the login page.

### Light / dark

- An inline script in `index.html` sets `data-theme="light|dark"` on `<html>` before the first paint, so
  the page never flashes the wrong theme. A saved choice wins; otherwise it follows the OS setting.
- `ThemeService` (`theme` signal, `toggle()`) flips `data-theme` and saves the choice in `localStorage`
  under `theme`. While nothing is saved, it follows OS changes live.
- `ThemeToggleComponent` is the sun/moon icon button, shown in the top bar and on the login page.

### Dialogs

- `DialogComponent` (`app-dialog`) wraps a native `<dialog>` opened with `showModal()`. The parent binds
  `open` and closes it on `(closed)` (Escape, backdrop click, close button). `dismissible=false` blocks
  closing while a request runs. Content goes in `.dialog-body` and `.dialog-actions`.
- `ConfirmDialogComponent` (`app-confirm-dialog`) asks before deleting (`title`, `confirmLabel`,
  `busyLabel`, `danger`, `busy`; outputs `confirmed` / `cancelled`). The message and any error notice are
  projected. Delete failures are shown inside it; the app never uses `confirm()` or `alert()`.

---

## Top Bar (NavbarComponent)

Shown on every signed-in page as `<app-navbar />` (no inputs). Sticky, frosted, hairline bottom.

- **Home link** (logo + "Second Brain"): always goes to `/notes`.
- **Section menu**, separate from the home link: the button shows the current section (Notes,
  Administration or Profile, worked out from the URL). The menu lists **Notes**, plus **Administration**
  for admins only; the current one is ticked.
- **Right side**: the light/dark switch, then the **account menu** (button shows the username) with
  **Profile** (`/user`), **About** (expands in place to show the frontend version and the backend version
  from `GET /version`, fetched once on first open) and **Sign out**. There is no role label in the bar.
- Menus close on an outside click, on Escape, and after choosing an item.
- On narrow phones the "Second Brain" text is hidden (the logo stays) and long usernames are cut with an
  ellipsis.

---

## Routing

| Path | Component | Guard |
|------|-----------|-------|
| `/login` | `LoginComponent` | redirect to `/notes` if a token is stored |
| `/notes` | `NotesComponent` | `AuthGuard` |
| `/notes/:id` | `NoteDetailComponent` | `AuthGuard` |
| `/user` | `UserComponent` | `AuthGuard` |
| `/admin` | `AdminComponent` | `AuthGuard` + `AdminGuard` |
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

- On load: fetch notes with default params (newest first)
- Search panel: `search` input, a **Keyword / Semantic** switch (`search_type` `like` / `semantic`), a
  results-count field (`top_k`, semantic only) and a Search button (Enter also searches)
- **Sort by** select: Newest first (`id desc`, default), Oldest first (`id asc`), Recently updated
  (`updated_at desc`), Content A–Z (`content asc`), Content Z–A (`content desc`). Changing it reloads page 1.
- Notes are list rows: the text (up to two lines) and a mono meta line `#id · Created · Updated`
  (plus `User N` for admins). The whole row links to `/notes/:id`.
- Display `score` as a "0.93 match" pill on each row when the search type is `semantic`
- Pagination: Prev / Next, page numbers (on phones `page / pages`), and a per-page select (5/10/25/50)
- Create note: **New note** opens a dialog with a textarea
- On `POST /notes` 409 response: the dialog shows the message and the `similar_notes` list with scores,
  with **Create anyway** (resubmits) or Cancel
- The user id and the delete button are shown only to admins (role from `CurrentUserService`); delete asks
  in a confirm dialog first

---

## Note Detail Page Behavior

- "← Notes" back link, the full note text (line breaks kept), and ID / Created / Updated
- **Delete note** asks in a confirm dialog, then returns to `/notes`; a failure shows inside the dialog

---

## User Page Behavior

- Shows the current user (from `CurrentUserService`: username and role) and lets them change their
  username and password (each in a dialog) and send feedback
- Change password (`PATCH /users/me/password`): on success the user stays signed in, the modal closes and
  the page shows "Password changed. You were signed out on your other devices." (the backend keeps this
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

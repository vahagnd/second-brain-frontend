# FRONTEND.md

A plain HTML, CSS and JavaScript site for the Second Brain backend. No framework, no npm, no build step:
nginx serves `src/` as it is and proxies `/api/` to the gateway. Every page is its own HTML file with one
ES-module script.

## Folder Structure

```
src/
  index.html         # the landing page (static, written out in full)
  login.html  notes.html  user.html  admin.html   # page shells: <head> + empty <header>/<main>
  css/
    fonts.css        # @font-face for the bundled fonts
    tokens.css       # every colour, shadow, radius, motion value (light + dark)
    components.css   # indigo `ui-` base and components (trimmed copy of the skill's file)
    app.css          # app shell: top bar, notes panes, pages, fields, notices, menus, dialogs, tables, sign-in
    landing.css      # landing page only: header, hero, frames, index, steps, facts, Q&A, CTA, footer, reveal
  js/
    api.js           # the only code that calls the backend; stored token; ApiError; frontendVersion()
    auth.js          # page guards (requireUser / requireAdmin), cached /users/me, signOut()
    theme.js         # light / dark switch
    topbar.js        # top bar of signed-in pages
    dialog.js        # confirm and form dialogs on the native <dialog>
    dom.js           # el() and small helpers (icons, dates, fields, selects, segmented switch, notices)
    console.js       # layout of Profile and Administration: section menu, cards, form rows, footer status
    pages/
      landing.js  login.js  notes.js  user.js  admin.js   # one per page
  assets/fonts/      # Inter (variable) + IBM Plex Mono .woff2, with OFL licences
  assets/shots/      # landing-page screenshots of the app (made-up notes), light + dark, JPEG at 2x
  favicon.svg | favicon.ico | apple-touch-icon.png
nginx.conf           # becomes /etc/nginx/templates/default.conf.template in the image
Dockerfile           # nginx:alpine + src/ + nginx.conf, no build stage
```

Each app page has the same `<head>`: an inline theme script, icons, the four stylesheets in the order
above (the landing page swaps `app.css` for `landing.css`), and `<script type="module" src="/js/pages/<page>.js">`. All paths are absolute (`/css/…`,
`/js/…`) because pages are also served under `/notes/<id>`.

### Code rules

- User content (notes, usernames, feedback) only ever reaches the page as text: through `el()` children
  or `textContent`, never `innerHTML`. `innerHTML` is used only for our own static SVG icons in `dom.js`.
- Colours live only in `css/tokens.css`; other files use the tokens.
- No external requests besides `/api/`: fonts are bundled, there is no CDN.
- Each page script awaits its guard first (top-level `await`), then builds the page.

---

## Serving (nginx)

| Path | Serves |
|------|--------|
| `/` | `index.html`, the landing page |
| `/login`, `/user`, `/admin` | `login.html`, `user.html`, `admin.html` |
| `/notes`, `/notes/<number>` | `notes.html` (the script reads the id from the URL) |
| `/version.json` | `{"version": "<GIT_VERSION>"}` |
| `/api/…` | proxied to `http://gateway:8000` |
| a file under `src/` | the file |
| anything else | 302 → `/notes` |

- Redirects are relative (`absolute_redirect off`), so they keep the published port (4200).
- HTML, CSS and JS are sent with `Cache-Control: no-cache` (always revalidated), because file names are
  not fingerprinted. Fonts are cached for a year, icons and screenshots (`png`, `ico`, `svg`, `jpg`,
  `webp`) for 7 days.

### Version

There is no build step to write the version into the code. The nginx image runs `envsubst` on
`/etc/nginx/templates/*.template` when the container starts, so `nginx.conf` answers `/version.json` with
the `GIT_VERSION` environment variable. `docker-compose.yml` passes `GIT_VERSION` (set by
`make start-daemon` from `git describe --tags --always`); the Dockerfile defaults it to `dev`.
`frontendVersion()` in `api.js` reads it and falls back to `dev`.

---

## Look & Theme

- The UI follows the **indigo product style**: white / near-black surfaces, one indigo accent, Inter for
  text and IBM Plex Mono for small labels (eyebrows, field labels, table heads, meta lines), gradient
  primary buttons, frosted ghost buttons, hairline dividers, status dots in notices and tags.
- Signed-in pages: a 56px top bar on `--bg`, content on `--bg-2`, cards on `--surface`. The notes page
  fills the area under the top bar with its two panes.
- Profile and Administration are **console pages** (`console.js`, `.console`): a compact header (mono
  crumb, 26px title without a full stop, one plain line), a section menu on the left (a row of tabs below
  860px) and one section shown at a time. Each section is a **card**: a title bar (title, one-line
  description, tools such as search on the right), labelled rows or a table, and a footer on `--bg-2`
  with the status of the last action on the left and the buttons or row count on the right. Wording is
  plain and formal.
- Tables use `stack-table` + `data-label`, so each row becomes a card below 760px.
- App icon: "linked dots" in white on an indigo rounded square (`favicon.svg`, with `favicon.ico` and
  `apple-touch-icon.png`). `brandMark()` in `dom.js` draws the same mark inline.

### Light / dark

- An inline script in each page's `<head>` sets `data-theme="light|dark"` on `<html>` before the first
  paint: the saved choice wins, otherwise the OS setting.
- `theme.js`: `themeMenuItem()` is the account-menu row with the sun / moon icon: "Dark mode" (moon) in
  light mode, "Light mode" (sun) in dark mode;
  `themeButton()` is the sun / moon icon button in the top-right corner of the sign-in page (which has no
  menu). Either one flips `data-theme` and saves the choice in `localStorage` under `theme`. While
  nothing is saved, the page follows OS changes live.

### Dialogs (`dialog.js`)

Built on the native `<dialog>` with `showModal()`. They close on Escape, a backdrop click or the close
button, except while their request runs. A failure shows inside the dialog and the dialog stays open;
nothing is re-sent on its own. The app never uses `confirm()` or `alert()`.

```js
confirmDialog({ title, message, confirmLabel = 'Delete', busyLabel = 'Deleting…', danger = true, action })
  // → Promise<boolean>: true after `action()` succeeded, false when cancelled
formDialog({ title, fields: [{ name, label, type, value, autocomplete, options }], submitLabel, busyLabel, action })
  // → Promise<boolean>: every field is required; `action(values)` runs on submit
```

---

## Top Bar (`topbar.js`)

`mountTopbar(user, current)` renders into `<header data-topbar>` on every signed-in page and returns
`{ setUser(user) }`.

- **Brand** (mark + "Second Brain"): goes to `/notes`.
- **Links**: Notes, plus Admin for admins only; the current page is highlighted.
- **Right side**: the **account button** (initial + username). It opens a menu with **Profile**
  (`/user`), **Dark mode / Light mode** (sun / moon icon; the menu stays open after a click), **About** (expands in place to show the frontend version from
  `/version.json` and the backend version from `GET /version`, both fetched on first open) and
  **Sign out**.
- The menu closes on an outside click and on Escape (focus returns to the button).
- Below 700px the page links and the username move into the account menu.
- The bar is sticky and turns frosted once the page scrolls under it.

---

## Authentication

The backend issues one opaque token per login (`POST /auth/login` → `{access_token, token_type}`), valid
for 30 days. There is no refresh token. The token is never parsed: role and username come from
`GET /users/me`.

### Token (`api.js`)

`token.get()`, `token.set(value)`, `token.clear()`: `localStorage` key `access_token`. `clear()` also
removes the legacy `refresh_token` key.

### Requests (`api.js`)

- `request()` sends JSON to `/api/v1…` with `Authorization: Bearer <token>` on every call except
  `/auth/login`, `/auth/signup`, `/health` and `/version`. It never retries.
- A failure rejects with `ApiError { status, body, message }`. `message` is the backend's `detail`
  (string, or the joined 422 messages) or `message`; `status` is 0 when the server could not be reached.
- **401**: if a token is still stored, it is cleared and the browser goes to `/login`, once. The change of
  the user's own password (`own401`) handles its 401 itself (wrong current password) and does not end the
  session. Login and signup send no token, so their 401/409 never redirect.
- `api` has one function per endpoint in [API.md](API.md): `health, version, signup, login, logout, me,
  renameMe, changeMyPassword, sendFeedback, listNotes, createNote, getNote, deleteNote, listUsers, getUser,
  createUser, renameUser, setUserPassword, deleteUser, listFeedback, deleteFeedback`.

### Guards (`auth.js`)

- `requireUser()`: no token → `/login`. Otherwise resolves with `GET /users/me` (fetched once per page
  load; a failed load is not kept). If it fails for a reason other than 401 (server down), `<main>` shows
  "Could not load your account." with a **Try again** button.
- `requireAdmin()`: like `requireUser()`, and anyone whose `role` is not `"admin"` goes to `/notes`.
- `setCurrentUser(user)` replaces the cached user after a username change.
- The sign-in page goes straight to `/notes` when a token is stored.

### Sign out

`signOut()`: `POST /auth/logout` (deletes only this session's token on the backend), then the token is
cleared locally even if the call failed, then `/login`.

---

## Landing Page (`/`)

A static product page for people who are not signed in. Its inline `<head>` script sends anyone with a
stored token straight to `/notes` (before the first paint), so signed-in users never see it.

- **Header**: brand (links to `/`), section links (Write, Search, Duplicate check, Questions), the
  light/dark button, Sign in (`/login`) and Create account (`/login#signup`). Frosted once the page scrolls.
  Below 1000px the section links and Sign in move into a full-height menu opened by the menu button
  (closes on a link, Escape, or when the window grows past 1000px).
- **Sections**, alternating light / alt / dark bands: hero (headline, Create an account / Sign in, the
  notes screenshot) → an index of the three features → 01 Write (three steps) → 02 Search (dark; search
  screenshot and two facts) → 03 Duplicate check (duplicate-warning screenshot) → Questions (privacy,
  no email, phones, profile changes, light/dark, feedback) → a dark final call to action → footer.
- **Screenshots** are real captures of the app with made-up notes, in `assets/shots/`. Each comes in a
  light and a dark file; CSS shows the one matching `data-theme`. Only the hero's light image loads
  eagerly; the rest use `loading="lazy"`.
- **Motion** (`landing.js`): blocks fade up once as they scroll into view (IntersectionObserver). With
  reduced motion, or without IntersectionObserver, everything is shown at once.
- No backend calls.

---

## Sign-in Page (`/login`)

- One card: brand (links back to `/`), title ("Welcome back." / "Create your account."), a **Sign in / Sign up** switch,
  username, password and a full-width submit button. The light/dark switch sits in the top-right corner.
  No version is shown here; it is in the account menu's About after signing in.
- `/login#signup` (the landing page's Create account links) opens with Sign up selected; plain `/login`
  opens on Sign in.
- Sign in: `POST /auth/login`, store the token, go to `/notes`. 401 → "Wrong username or password."
- Sign up: `POST /auth/signup`, show "Account created. Signing you in…", then sign in as above.
  409 → "That username is already taken." If the account was created but the sign-in failed, the card
  switches to Sign in.
- Empty fields → "Enter a username and a password."

---

## Notes Page (`/notes`, `/notes/<id>`)

Two panes under the top bar, each scrolling on its own: the **list** on the left (320–400px, on
`--bg-2`) and the **reader** on the right. Below 900px only one shows: the list, or the open note with an
**All notes** back link.

Opening a note uses `history.pushState` (`/notes/<id>`), so the list, search, sort and page stay as they
are; Back / Forward move between notes, and `/notes/<id>` can be opened directly. Cmd/Ctrl-click on a
row opens it in a new tab. Only the newest list request and the newest note request may render.

### Write a note

- A textarea at the top of the list; **Save** (enabled when the text is not blank) or Ctrl/Cmd + Enter
  saves it with `POST /notes` (text trimmed).
- On success the box clears, the list reloads from page 1 and the new note opens in the reader.
- On **409**, a warning under the box shows the `message` and the `similar_notes` (each links to that note
  and shows its score as "0.97 match") and offers **Save anyway** (sends the same text again), **Keep
  editing** (unlocks the box) or **Discard** (clears it). The box is read-only while the warning shows.
- Other failures show "Could not save the note." with the reason.

### Search, sort, pages

- Search field + **Search** button (Enter also searches). A **Keyword / Semantic** switch sets
  `search_type` (`like` / `semantic`, Keyword by default); Semantic also shows a **Results** count
  (`top_k`, default 5). Switching the type or changing the count re-runs an active search.
  **Clear search** appears while a search is active.
- `search`, `search_type` and `top_k` are only sent while searching.
- **Sort** select: Newest first (`id desc`, default), Oldest first (`id asc`), Recently updated
  (`updated_at desc`), Content A–Z (`content asc`), Content Z–A (`content desc`).
- Pager at the bottom of the list: previous / next with `page / pages`, and a per-page select
  (5 / 10 / 25 / 50, default 10). Changing search, sort or page size goes back to page 1. If the current
  page no longer exists (e.g. after a delete), the last page loads.
- A count above the list: "23 notes", or "11 found" while searching.

### List rows

The text (up to two lines) and a mono meta line `date · #id`, plus the owner for admins (`alice (#3)`, as in the reader) and "0.93 match"
in semantic search. The open note's row is highlighted. Empty states: "No notes yet. Write your first one
above." / "Nothing matches “…”." A failed load shows the reason and **Try again**.

### Reader

- With no note open: the app mark and "Pick a note to read it."
- A note: eyebrow `Note #id`, **Delete**, the full text (line breaks kept), then Created / Updated / ID
  and, for admins, Owner as `username (#id)`, e.g. `alice (#3)`. The usernames come from
  `GET /admin/users`, loaded once per page; if that fails, Owner shows `user 3`.
- 404 or 403 → "This note does not exist or was deleted."
- **Delete** asks in a confirm dialog; on success the reader goes back to `/notes` and the list reloads.
  A failure shows inside the dialog.

---

## Console Layout (`console.js`)

```js
consolePage({ crumb, title, sub, sections: [{ id, label, node }], onShow })  // → { setCount(id, n) }
card({ title, desc, tools, body, foot, flush })   // flush: no body padding (tables)
formRow(label, control, hint)                     // label column (200px) beside the control or value
statusLine(note)                                  // → { node, set(kind, text) }: 'ok' | 'error' dot, or a plain note
footer(status, ...buttons)                        // status left, buttons right
```

- The section shown follows the URL hash (`#account`, `#users`, …); the menu links set it, so Back,
  reload and shared links keep the section. An unknown hash shows the first section.
- `setCount` shows a number next to a menu item (Administration: users and feedback counts).

---

## Profile Page (`/user`)

Crumb "Settings", title "Profile". Sections: **Account** (`#account`), **Password** (`#password`),
**Feedback** (`#feedback`). Everything is edited in place, no dialogs.

- **Account** card: Username (input, hint "Used to sign in."), Role (Administrator / User) and User ID
  (read-only rows). Footer: **Cancel** (enabled when the field changed; puts it back) and **Save changes**
  (enabled when changed and not blank). `PATCH /users/me`; on success "Username updated." and the top bar
  shows the new name. 409 → "Username already taken."
- **Password** card: Current password, New password, Confirm new password. The footer note says "Other
  sessions are signed out after a change." **Update password** checks that all three are filled ("Fill in
  all three fields.") and that the new ones match ("The new passwords do not match."), then
  `PATCH /users/me/password`. On success the user stays signed in, the fields clear and the footer shows
  "Password changed. You were signed out on your other devices." (the backend keeps this session's token
  and deletes all others). 401 → "Current password is incorrect."
- **Feedback** card: Message (textarea). Footer note "Visible to administrators only."; **Submit
  feedback** (`POST /users/feedback`) → "Feedback submitted." and the box clears. Blank → "Enter a message
  first."
- Typing in a section clears its last status.

---

## Administration Page (`/admin`)

Admins only (`requireAdmin`). Crumb "Admin console", title "Administration". Sections: **Users**
(`#users`) and **Feedback** (`#feedback`), with their counts in the menu. Feedback loads the first time
its section is shown. Nothing navigates away: edits use dialogs.

### Users

- Title bar: **Search users** (filters the table as you type, by username or ID) and **New user**.
- Table: ID, Username (initial + name, a "You" tag on your own row), Role (Administrator / User), and per
  row:
  - **Rename**: form dialog → `PATCH /admin/users/{id}`; 409 → "That username is already taken." inside
    the dialog.
  - **Reset password**: form dialog → `PATCH /admin/users/{id}/password`. This deletes all of that user's
    tokens; when admins reset their own password here, their next request gets a 401 and they go to
    `/login`.
  - **Delete**: confirm dialog → `DELETE /admin/users/{id}` (a stronger warning on your own account).
- **New user**: form dialog with Username, Password and Role → `POST /admin/users`; 409 → "That username is
  already taken." inside the dialog.
- Footer: the last action's result on the left ("User “carol” created.", "Username changed.", "Password
  reset for …", "User … deleted."), the row count on the right ("3 users", or "1 of 3 users" while
  searching).

### Feedback

- Title bar: **Search feedback** (message text or sender).
- Table of `GET /admin/feedback`: ID, From (`username (#id)` from the users list, or `user N`), Message
  (line breaks kept), Submitted, Updated, and **Delete** (confirm dialog → `DELETE /admin/feedback/{id}`).
- Footer: the last action's result and the count ("2 messages").
- Empty states: "No feedback yet." / "No feedback matches this search."

Tables use `stack-table`: below 760px each row becomes a block with the column names on the left and the
row buttons underneath. A failed load shows the reason and **Try again** inside the card.

---

## Running

- `make start-daemon` / `make stop` / `make restart`: build and run the image with docker compose
  (port 4200, `second_brain_network`, backend gateway reachable as `gateway`).
- `make dev`: runs `nginx:alpine` with `src/` and `nginx.conf` mounted from disk on port 4200, so an edit
  shows on the next reload. Stop the compose container first; the backend must be running.

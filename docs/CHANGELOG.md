# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

  - Admins can change a user's role from the Users table (#11)
    <details>
    Detailed description: each row in Administration → Users, except your own, has a **Change role** button. It opens a dialog with a Role select (User / Administrator), set to the current role, and a note that a change signs the user out of all sessions. Submitting a different role calls `PATCH /admin/users/{id}/role` (new `api.setUserRole`); the footer then says "carol is now an Administrator. All of their sessions were signed out." and the table reloads. Submitting the same role sends no request and says "Nothing changed." Errors (404, 409 for your own role, network) show inside the dialog, which stays open. Your own row has no button because the backend refuses to change your own role, so one admin always remains. `formDialog` takes an optional `message` shown above the fields. `docs/analytics/API.md` and `docs/API_CHANGELOG.md` are re-copied from the backend (role endpoint, initial admin seed, `POST /admin/users` now rejects unknown roles with 422; the New user dialog only offers User and Administrator, so it is unaffected).
    </details>

  - **Breaking (dev setup):** Rebuilt the frontend without a framework: plain HTML, CSS and JavaScript served by nginx (#26)
    <details>
    Detailed description: the Angular 17 app is removed together with npm (`package.json`, `angular.json`, `tsconfig*`, `src/app`, `src/environments`). Each page is now one HTML file (`login`, `notes`, `user`, `admin`) with one ES-module script in `src/js/pages/`; shared code is in `src/js/` (`api.js` for every backend call and the token, `auth.js` guards, `topbar.js`, `dialog.js`, `theme.js`, `dom.js`). Styles are `src/css/{fonts,tokens,components,app}.css` in the indigo style. There is no build step: the Dockerfile copies `src/` into `nginx:alpine`. `docker-compose.yml` is unchanged.
    Layout: a top bar replaces the side menu (brand, Notes, Admin for admins, account menu with Profile, a Dark mode / Light mode row with the sun / moon icon, About and Sign out; below 700px the links move into the menu). The notes page keeps the list + reader layout, write box, similar-notes warning, Keyword / Semantic search, sort and paging. For admins, the list rows and the reader show the note's owner as `username (#id)`; the sign-in page shows no version (it is under About in the account menu). Profile and Administration are console pages: a section menu on the left (sections in the URL hash: `#account`, `#password`, `#feedback`, `#users`), each section a card with labelled rows or a table and a footer with the status and buttons. Profile adds a Confirm new password field; Administration adds search in both tables, counts in the menu, and a New user dialog instead of the inline form. URLs are unchanged (`/login`, `/notes`, `/notes/<id>`, `/user`, `/admin`); unknown paths go to `/notes`.
    nginx: page routes map to their HTML file; HTML/CSS/JS are sent with `Cache-Control: no-cache` because file names are no longer fingerprinted; redirects are relative so they keep port 4200. The frontend version is no longer written into the code at build time: nginx fills `GIT_VERSION` into its config when the container starts and serves it at `/version.json`.
    Upgrade: `npm start` / `npm run build` are gone; use `make start-daemon` as before, or the new `make dev` to serve `src/` from disk. Delete any local `node_modules/`, `dist/` and `.angular/`. No API changes; stored sign-ins and the theme choice keep working.
    </details>

  - Reworked the whole UI: indigo style, side menu, list + reader for notes, light/dark mode and an app icon (#24)
    <details>
    Detailed description: every screen is restyled with the indigo design system (white / near-black surfaces, one indigo accent, Inter + IBM Plex Mono bundled in `src/assets/fonts/` under the OFL, gradient primary and frosted ghost buttons, hairline dividers). Global styles are split into `src/styles/{fonts,tokens,components,app}.css`; colours exist only in `tokens.css`.
    Layout: the top bar is replaced by a side menu (`ShellComponent`, the parent route of every signed-in page). It has the "Second Brain" home link (always `/notes`), Notes and, for admins only, Administration (#17), and at the bottom the light/dark switch and an account menu with Profile, About (frontend/backend versions in the same ink as the other items, #10) and Sign out. There is no user/admin label (#15). Below 900px the side menu is a drawer opened from a small top bar. `NavbarComponent` is removed.
    Notes: one page with the list on the left and the reader on the right; `/notes/:id` is now a child route shown in the reader, so opening a note keeps the list, search and page. On phones only one pane shows, with an "All notes" back link. A "Write a note" box at the top of the list replaces the New note dialog (Ctrl/Cmd + Enter saves; the new note opens). The 409 "similar notes" warning shows under the box with Save anyway / Keep editing / Discard. A Sort by select replaces column-header sorting (newest, oldest, recently updated, content A–Z / Z–A; the old "no sort" state was the same as newest first). A Keyword / Semantic switch replaces the checkbox. The delete button moved from the list rows (admins) to the reader.
    Profile is a settings page (Account, Password, Feedback sections with a label column), edited in place without dialogs. Administration keeps its tables and dialogs inside the new layout.
    Light/dark: an inline script in `index.html` picks the theme before the first paint (saved choice, otherwise the OS setting). The sun/moon switch saves the choice in `localStorage` under `theme` (`ThemeService`, `ThemeToggleComponent`).
    App icon (#18): "linked dots" on an indigo square, as `favicon.svg` with `favicon.ico` / `apple-touch-icon.png` fallbacks.
    Deletes use an in-app confirm dialog instead of the browser's `confirm()` / `alert()`, and failures show inside it. No API changes; URLs stay the same.
    </details>

  - **Breaking:** Switched to the backend's single-token auth (backend #63)
    <details>
    Detailed description: `POST /auth/login` now returns one opaque token (`access_token`) and no `refresh_token`; `POST /auth/refresh` no longer exists. `TokenService` stores only that token (`getToken`/`setToken`/`clearToken`, which also removes the old `refresh_token` key) and no longer decodes it, so role and username come from `GET /users/me` through the new `CurrentUserService`, which caches the user per token. `AdminGuard` is now asynchronous and redirects to `/notes` when the user is not an admin or `/users/me` fails; the notes page shows the user id column and the delete button from the same source. The interceptor no longer refreshes: any 401 (except on login, signup and the password change, which handle their own) clears the token and redirects to `/login`, once. After changing their own password the user stays signed in, and the page shows "Password changed. You were signed out on your other devices." Sessions from the old JWT tokens are no longer valid: the first request returns 401 and users must log in again.
    </details>

  - Reorganized project docs and agent rules
    <details>
    Detailed description: renamed `docs/analytics/API_ANALYTICS.md` → `API.md` and `FRONTEND_ANALYTICS.md` → `FRONTEND.md`; added `docs/API_CHANGELOG.md` (copy of the backend changelog); `API.md` is re-synced from the backend (21 endpoints, `POST /auth/refresh` removed); `docs/CHANGELOG.md` is now the frontend changelog. Rewrote `AGENTS.md` (project summary, reference docs and how to sync them, git rules, commands, changelog and release routine, skills) and added `CLAUDE.md` pointing to it. Documentation only; no code changes.
    </details>

---

## [0.1.0] - 2026-05-03

> Changelog not maintained prior to this release.

---

[0.1.0]: https://github.com/vahagnd/second-brain-frontend/releases/tag/v0.1.0
[Unreleased]: https://github.com/vahagnd/second-brain-frontend/compare/v0.1.0...develop

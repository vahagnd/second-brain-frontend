# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

  - Reworked the whole UI in the indigo product style, with light/dark mode and an app icon (#24)
    <details>
    Detailed description: every screen (login, notes, note detail, profile, administration, top bar) is restyled with the indigo design system: white / near-black surfaces, one indigo accent, Inter + IBM Plex Mono (bundled in `src/assets/fonts/`, OFL), gradient primary and frosted ghost buttons, hairline dividers. Global styles are split into `src/styles/{fonts,tokens,components,app}.css`; colours exist only in `tokens.css`, and the old per-page colours are gone.
    Light/dark: an inline script in `index.html` picks the theme before the first paint (saved choice, otherwise the OS setting); a sun/moon switch in the top bar and on the login page flips it and saves it in `localStorage` under `theme` (new `ThemeService`, `ThemeToggleComponent`).
    Top bar: the "Second Brain" home link always goes to `/notes` and is separate from the section menu (Notes, plus Administration for admins) (#17). The right side has the theme switch and one account menu (Profile, About with frontend/backend versions in the same ink as the other items (#10), Sign out); the user/admin label is removed (#15). The `breadcrumbs` input is gone: `<app-navbar />` works out the section from the URL.
    App icon (#18): "linked dots" on an indigo square, as `favicon.svg` with `favicon.ico` / `apple-touch-icon.png` fallbacks, and inline next to the name.
    Notes: notes are list rows (text, then `#id · created · updated`, plus user id for admins, a "match" pill with the score in semantic search). Column-header sorting is replaced by a **Sort by** select (newest, oldest, recently updated, content A–Z / Z–A); the old "no sort" state is dropped, which was the same as newest first. The semantic checkbox is now a Keyword / Semantic switch.
    Dialogs: New note, edit username / password and every delete use styled in-app dialogs (`app-dialog` on the native `<dialog>`, `app-confirm-dialog`) instead of overlays and the browser's `confirm()` / `alert()`; delete failures show inside the dialog. Escape or a backdrop click closes a dialog, except while its request runs.
    Phones: tables turn into one card per row, toolbars and buttons stack, touch targets are at least 44px. No API, guard, interceptor or route changes.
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

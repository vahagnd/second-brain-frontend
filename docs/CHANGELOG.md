# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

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

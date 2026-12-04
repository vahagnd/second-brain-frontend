# AI Agent Rules

## Project
Plain HTML, CSS and JavaScript (ES modules) for the Second Brain REST backend: one HTML file and one page
script per page, no framework, no npm, no build step. Base path `/api/v1`; nginx serves `src/` as it is and
proxies `/api/` to the gateway. Keep it that way: do not add a framework, bundler or package manager.

## Reference
- API spec: [docs/analytics/API.md](docs/analytics/API.md) — source of truth for all endpoints, request/response shapes, status codes, and error responses
- API changelog: [docs/API_CHANGELOG.md](docs/API_CHANGELOG.md) — what changed in the backend API, including breaking changes and how clients must adapt
- Frontend spec: [docs/analytics/FRONTEND.md](docs/analytics/FRONTEND.md) — folder structure, component contracts, page behaviors

`API.md` and `API_CHANGELOG.md` are copies of `second-brain-backend/docs/analytics/API.md` and
`second-brain-backend/docs/CHANGELOG.md`. Do not edit them here; re-copy them from the backend when it changes.
When they change, check the frontend against them (`src/js/api.js`, the guards in `src/js/auth.js`, the page scripts) and update
`FRONTEND.md` to match.

---

## Asking questions
- If anything in a request is unclear or can be read more than one way (which issues, which repo, what
  should change), ask before acting instead of guessing.
- Ask about what the app should do, in plain language; decide technical details yourself.

## Git rules
- Work only on `feature/*` or `bugfix/*` branches. Before making any change, check the current branch; if it is not a feature/bugfix branch, create or switch to one first.
- Never commit, push, merge, rebase, reset or force-push on `master` or `develop`, and never delete them.
- Changes reach `develop`/`master` only through pull requests; never merge PRs yourself.

## Commands
- `make start-daemon` / `make stop` / `make restart` — build and run the image with docker compose (port 4200)
- `make dev` — serve `src/` from disk with nginx on port 4200 (stop the compose container first); edits show on reload
- There are no tests or linters yet. Minimum check: `docker compose build` succeeds and the pages load
  without console errors.
- The app version comes from git: `make start-daemon` passes `GIT_VERSION` (`git describe --tags --always`),
  and nginx serves it at `/version.json` when the container starts. Never write a version into the code.

## After adding new features
- Update [docs/analytics/FRONTEND.md](docs/analytics/FRONTEND.md) so it matches the code.
- Add the change to the frontend changelog [docs/CHANGELOG.md](docs/CHANGELOG.md) under `## [Unreleased]`.
  Use this format for each entry:
```
  - Short summary line
    <details>
    Detailed description: inputs, outputs, error cases, side effects.
    </details>
```

## After every release

A release is a version tag (`vX.Y.Z`) on `master`. Before tagging, close that version in
`docs/CHANGELOG.md`: add a `## vX.Y.Z — YYYY-MM-DD` heading at the top, above the entries it covers, with a
short summary of the release (a few bullets, plus anything breaking and how to upgrade). The commit that
adds it is the one that gets tagged.

## Skills to use

- `indigo-product-style`: the house style this repo follows. Read it before adding or reviewing code.
- `github-issues`: the issue → branch → commit → PR workflow and board fields. Follow it for any change;
  in this repo branch from and open PRs against `develop`.

# AI Agent Rules

## Project
Angular 17+ single-page app (standalone components, lazy-loaded routes, plain CSS) for the Second Brain
REST backend. Base path `/api/v1`; served by nginx, which proxies `/api/` to the gateway.

## Reference
- API spec: [docs/analytics/API.md](docs/analytics/API.md) — source of truth for all endpoints, request/response shapes, status codes, and error responses
- API changelog: [docs/API_CHANGELOG.md](docs/API_CHANGELOG.md) — what changed in the backend API, including breaking changes and how clients must adapt
- Frontend spec: [docs/analytics/FRONTEND.md](docs/analytics/FRONTEND.md) — folder structure, component contracts, page behaviors

`API.md` and `API_CHANGELOG.md` are copies of `second-brain-backend/docs/analytics/API.md` and
`second-brain-backend/docs/CHANGELOG.md`. Do not edit them here; re-copy them from the backend when it changes.
When they change, check the frontend against them (`ApiService` types, interceptor, guards) and update
`FRONTEND.md` to match.

---

## Git rules
- Work only on `feature/*` or `bugfix/*` branches. Before making any change, check the current branch; if it is not a feature/bugfix branch, create or switch to one first.
- Never commit, push, merge, rebase, reset or force-push on `master` or `develop`, and never delete them.
- Changes reach `develop`/`master` only through pull requests; never merge PRs yourself.

## Commands
- `npm start` — dev server; `npm run build` — production build (no test or lint scripts yet, so a passing build is the minimum check)
- `make start-daemon` / `make stop` / `make restart` — run in Docker
- The app version comes from git: `prebuild` writes `GIT_VERSION` (`git describe --tags`) into
  `src/environments/*.ts`. Do not edit `appVersion` by hand; `package.json` stays at `0.0.0`.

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

- `angular-frontend-style`: the house style this repo follows. Read it before adding or reviewing code.
- `github-issues`: the issue → branch → commit → PR workflow and board fields. Follow it for any change;
  in this repo branch from and open PRs against `develop`.

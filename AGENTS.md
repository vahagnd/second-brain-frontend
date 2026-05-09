# AGENTS.md

## Reference

- API spec: [docs/analytics/API_ANALYTICS.md](docs/analytics/API_ANALYTICS.md) — source of truth for all endpoints, request/response shapes, status codes, and error responses
- Frontend spec: [docs/analytics/FRONTEND_ANALYTICS.md](docs/analytics/FRONTEND_ANALYTICS.md) — folder structure, component contracts, page behaviors

---

## Project

Angular 17+ multi-page SPA for a REST API backend.
Base path: `/api/v1`

---

## Rules

- Use Angular 17+ with standalone components
- Use Angular Router with lazy-loaded routes
- No CSS frameworks — plain CSS only
- No hardcoded tokens
- All API calls go through `ApiService`
- All endpoints are typed — no `any`
- Follow the folder structure in `FRONTEND_ANALYTICS.md` exactly

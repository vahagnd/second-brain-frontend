# AGENTS.md

## Reference

API spec: [docs/API_ANALYTICS.md](docs/API_ANALYTICS.md) — source of truth for all endpoints, request/response shapes, status codes, and error responses.

---

## Project

Angular multi-page SPA for a REST API backend.
Base path: `/api/v1`

---

## Rules

- Use Angular 17+ with standalone components
- Use Angular Router with lazy-loaded routes
- No CSS frameworks — plain CSS only
- No hardcoded tokens
- All API calls go through `ApiService`
- All endpoints are typed — no `any`
- Follow the folder structure below exactly

---

## Folder Structure

```
src/app/
  auth/
    login/
      login.component.ts
      login.component.html
      login.component.css
    auth.guard.ts
    token.service.ts
  notes/
    notes.component.ts
    notes.component.html
    notes.component.css
  admin/
    admin.component.ts
    admin.component.html
    admin.component.css
    admin.guard.ts
  core/
    api.service.ts
    auth.interceptor.ts
  app.routes.ts
  app.component.ts
```

---

## Routing

| Path | Component | Guard |
|------|-----------|-------|
| `/login` | `LoginComponent` | redirect to `/notes` if authenticated |
| `/notes` | `NotesComponent` | `AuthGuard` |
| `/admin` | `AdminComponent` | `AuthGuard` + `AdminGuard` |
| `**` | redirect to `/notes` | — |

---

## TokenService

Stores and retrieves tokens from `localStorage`.

```ts
getAccessToken(): string | null
getRefreshToken(): string | null
setTokens(access: string, refresh: string): void
clearTokens(): void
getRole(): string | null  // decoded from JWT payload
isAuthenticated(): boolean
```

Decode role from JWT payload — do not call the API for this.

---

## AuthInterceptor

- Attaches `Authorization: Bearer <access_token>` to every outgoing request
- On 401 response:
  1. Call `POST /auth/refresh` with the current refresh token
  2. Store new token pair
  3. Retry the original request
  4. If refresh also fails → call `TokenService.clearTokens()` → redirect to `/login`
- Do not intercept the login or refresh requests themselves

---

## AuthGuard

- If `TokenService.isAuthenticated()` is false → redirect to `/login`

## AdminGuard

- If `TokenService.getRole()` is not `"admin"` → redirect to `/notes`

---

## ApiService

Typed wrapper for all endpoints from [docs/API_ANALYTICS.md](docs/API_ANALYTICS.md). All methods return `Observable`.
Define interfaces for every request body and response shape.

---

## Notes page behavior

- On load: fetch notes with default params
- Search bar: `search` input + `search_type` select (`like` / `semantic`)
- Pagination controls: previous / next, show current page and total pages
- Sort controls: `sort_by` and `order_by` selects
- Create note: textarea + submit button, inline on the same page
- On `POST /notes` 409 response: show the `similar_notes` list with scores before allowing resubmit
- Display `score` field on note items when search type is `semantic`
- Delete button per note item

## Admin page behavior

- Table of all users: id, username, role
- Actions per row: edit username, change password, delete
- Form to create a new user: username, password, role select
- Do not navigate away for these actions — handle inline with modals or inline forms

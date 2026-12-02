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
  core/
    api.service.ts
    auth.interceptor.ts
    current-user.service.ts
  app.routes.ts
  app.component.ts
```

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

## Notes Page Behavior

- On load: fetch notes with default params
- Search bar: `search` input + `search_type` select (`like` / `semantic`)
- Pagination controls: previous / next, show current page and total pages
- Sort controls: `sort_by` and `order_by` selects
- Create note: textarea + submit button, inline on the same page
- On `POST /notes` 409 response: show the `similar_notes` list with scores before allowing resubmit
- Display `score` field on note items when search type is `semantic`
- The user id column and the delete button are shown only to admins (role from `CurrentUserService`)

---

## User Page Behavior

- Shows the current user (from `CurrentUserService`) and lets them change their username, change their
  password and send feedback
- Change password (`PATCH /users/me/password`): on success the user stays signed in, the modal closes and
  the page shows "Password changed. You were signed out on your other devices." (the backend keeps this
  session's token and deletes all others). On 401 it shows "Current password is incorrect."

---

## Admin Page Behavior

- Table of all users: id, username, role
- Actions per row: edit username, change password, delete
- Form to create a new user: username, password, role select
- Do not navigate away for these actions — handle inline with modals or inline forms
- Changing a user's password deletes all of that user's tokens; when admins change their own password
  here, their next request gets a 401 and they are sent to `/login`

import { Injectable } from '@angular/core';

/**
 * Stores the auth token from POST /auth/login in localStorage.
 *
 * The token is opaque: it is sent as is and never parsed. Whether it is still valid is decided by
 * the backend (a 401 ends the session, see the interceptor). Role and username come from
 * GET /users/me via CurrentUserService.
 */
@Injectable({ providedIn: 'root' })
export class TokenService {
  private readonly TOKEN_KEY = 'access_token';
  /** Left behind by the old JWT + refresh token flow; removed whenever the token is cleared. */
  private readonly LEGACY_REFRESH_KEY = 'refresh_token';

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  clearToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.LEGACY_REFRESH_KEY);
  }

  /** True when a token is stored. The backend may still reject it. */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

import { Injectable } from '@angular/core';
import { Observable, of, shareReplay, tap } from 'rxjs';
import { TokenService } from '../auth/token.service';
import { ApiService, UserResponse } from './api.service';

/**
 * Caches GET /users/me for the current token.
 *
 * The cache belongs to the token it was loaded with: after a new login or a logout the next
 * load() fetches again, so callers never have to clear it.
 */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private cachedToken: string | null = null;
  private user$: Observable<UserResponse> | null = null;

  constructor(
    private api: ApiService,
    private tokenService: TokenService
  ) {}

  load(): Observable<UserResponse> {
    const token = this.tokenService.getToken();
    if (!this.user$ || token !== this.cachedToken) {
      this.cachedToken = token;
      const shared$: Observable<UserResponse> = this.api.getMe().pipe(
        tap({ error: () => this.reset(shared$) }),
        shareReplay(1)
      );
      this.user$ = shared$;
    }
    return this.user$;
  }

  /** Replaces the cached user, e.g. after the username was changed. */
  set(user: UserResponse): void {
    this.cachedToken = this.tokenService.getToken();
    this.user$ = of(user);
  }

  /** A failed load is not cached, so the next load() tries again. */
  private reset(failed: Observable<UserResponse>): void {
    if (this.user$ === failed) {
      this.user$ = null;
    }
  }
}

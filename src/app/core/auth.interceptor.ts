import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { TokenService } from '../auth/token.service';
import { ApiService } from './api.service';

const SKIP_URLS = ['/auth/login', '/auth/refresh'];

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  const isSkipped = SKIP_URLS.some(url => req.url.includes(url));

  const addBearer = (r: HttpRequest<unknown>): HttpRequest<unknown> => {
    const token = tokenService.getAccessToken();
    if (!token) return r;
    return r.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  };

  const authReq = isSkipped ? req : addBearer(req);

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isSkipped
      ) {
        const refreshToken = tokenService.getRefreshToken();
        if (!refreshToken) {
          tokenService.clearTokens();
          router.navigate(['/login']);
          return throwError(() => error);
        }

        // Lazy-inject ApiService to avoid circular dependency
        const apiService = inject(ApiService);

        return apiService.refresh({ refresh_token: refreshToken }).pipe(
          switchMap(tokens => {
            tokenService.setTokens(tokens.access_token, tokens.refresh_token);
            const retryReq = addBearer(req);
            return next(retryReq);
          }),
          catchError(refreshError => {
            tokenService.clearTokens();
            router.navigate(['/login']);
            return throwError(() => refreshError);
          })
        );
      }
      return throwError(() => error);
    })
  );
};

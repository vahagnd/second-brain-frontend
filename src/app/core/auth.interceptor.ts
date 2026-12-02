import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { TokenService } from '../auth/token.service';

const PUBLIC_URLS = ['/auth/login', '/auth/signup'];
/** Here a 401 also means "wrong current password", so the page handles it instead. */
const OWN_401_URLS = ['/users/me/password'];

/**
 * Adds `Authorization: Bearer <token>` to every request except login and signup.
 *
 * A 401 means the backend no longer accepts the token (expired, logged out, password changed on
 * another device): the token is dropped and the user is sent to /login. Only the first 401
 * redirects; later ones find no token and are just passed on. Nothing is re-sent.
 * Login, signup and the password change handle their own 401s.
 */
export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);

  const isPublic = PUBLIC_URLS.some(url => req.url.endsWith(url));
  const handlesOwn401 = isPublic || OWN_401_URLS.some(url => req.url.endsWith(url));
  const token = tokenService.getToken();
  const authReq = !isPublic && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !handlesOwn401 &&
        tokenService.isAuthenticated()
      ) {
        tokenService.clearToken();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};

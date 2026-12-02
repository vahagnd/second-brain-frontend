import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { CurrentUserService } from '../core/current-user.service';

export const adminGuard: CanActivateFn = () => {
  const currentUser = inject(CurrentUserService);
  const router = inject(Router);
  const notes = router.createUrlTree(['/notes']);

  return currentUser.load().pipe(
    map(user => (user.role === 'admin' ? true : notes)),
    catchError(() => of(notes))
  );
};

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

// 💂 The guard at Bookaroo's front door. If nobody is signed in, it sends
// them to the sign-in page instead of letting them inside.
export const authGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.current() ? true : router.createUrlTree(['/sign-in']);
};

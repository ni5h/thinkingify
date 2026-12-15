import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionInfo } from '../models/account.model';
import { AccountService } from './account.service';
import { SessionService } from './session.service';

// 💂 The guards at Bookaroo's doors. They only decide which page to show.
// The server checks again every time before it shares or changes anything.

// Asks who's signed in. If the server can't answer, it counts as nobody.
const whoIsHere = (account: AccountService): Promise<SessionInfo | null> => account.load().catch(() => null);

// For the children's pages: a child must have been chosen.
export const authGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  const account = inject(AccountService);
  if (session.current()) return true;
  const info = await whoIsHere(account);
  if (info?.student) return true;
  return router.createUrlTree([info?.parent ? '/family' : '/sign-in']);
};

// For the family page: a parent must be signed in.
export const parentGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const info = await whoIsHere(inject(AccountService));
  return info?.parent ? true : router.createUrlTree(['/sign-in']);
};

// For the approvals page: only the grown-up in charge.
export const adminGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const info = await whoIsHere(inject(AccountService));
  return info?.parent?.isAdmin ? true : router.createUrlTree([info?.parent ? '/family' : '/sign-in']);
};

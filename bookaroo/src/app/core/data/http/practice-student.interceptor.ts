import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SessionService } from '../../session/session.service';

// Tells the server which pretend student is using the app.
// PRACTICE MODE ONLY: this is not real sign-in, because anyone could send any
// id. Real sign-in will replace this file.
export const practiceStudentInterceptor: HttpInterceptorFn = (request, next) => {
  const me = inject(SessionService).current();
  return me && request.url.startsWith('/api/') ? next(request.clone({ setHeaders: { 'X-Student-Id': me.id } })) : next(request);
};

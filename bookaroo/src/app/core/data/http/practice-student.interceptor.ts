import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SessionService } from '../../session/session.service';

// Tells the server which pretend student is using the app.
// PRACTICE MODE ONLY: anyone could send any id, so the server ignores this for
// real children. They're recognised by their parent's sign-in cookie instead.
export const practiceStudentInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionService);
  const me = session.current();
  return me && session.practising() && request.url.startsWith('/api/') ? next(request.clone({ setHeaders: { 'X-Student-Id': me.id } })) : next(request);
};

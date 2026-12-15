import { Component } from '@angular/core';

// The white card with the Bookaroo logo that the sign-in and family pages share.
@Component({
  selector: 'app-auth-frame',
  standalone: true,
  template: `
    <main class="mx-auto w-full max-w-md animate-slideUp px-4 py-10">
      <div class="mb-6 text-center">
        <div class="text-4xl" aria-hidden="true">📚</div>
        <p class="mt-1 font-display text-3xl text-ink">Bookaroo</p>
      </div>
      <section class="rounded-2xl border border-cloud bg-white p-6 shadow-sm">
        <ng-content />
      </section>
    </main>
  `,
})
export class AuthFrameComponent {}

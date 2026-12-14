import { Component } from '@angular/core';
import { PracticeBannerComponent } from '../../layout/practice-banner.component';

// The white card with the Bookaroo logo that all the sign-in pages share.
@Component({
  selector: 'app-auth-frame',
  standalone: true,
  imports: [PracticeBannerComponent],
  template: `
    <app-practice-banner />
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

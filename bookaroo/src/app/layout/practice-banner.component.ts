import { Component, inject } from '@angular/core';
import { SessionService } from '../core/session/session.service';

// The yellow strip that honestly says this is only practice. It shows up
// for pretend students, never for real children.
@Component({
  selector: 'app-practice-banner',
  standalone: true,
  template: `
    @if (session.practising()) {
      <p class="bg-amber px-4 py-1.5 text-center text-sm font-medium text-ink">
        🧪 Practice mode: everyone here is pretend, so don't type real names.
      </p>
    }
  `,
})
export class PracticeBannerComponent {
  readonly session = inject(SessionService);
}

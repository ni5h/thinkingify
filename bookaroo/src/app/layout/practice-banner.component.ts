import { Component } from '@angular/core';

// The yellow strip that honestly says this is only practice. Books and swaps
// are saved now, but there's no real sign-in, so it must stay pretend.
@Component({
  selector: 'app-practice-banner',
  standalone: true,
  template: `
    <p class="bg-amber px-4 py-1.5 text-center text-sm font-medium text-ink">
      🧪 Practice mode: everyone here is pretend, so don't type real names.
    </p>
  `,
})
export class PracticeBannerComponent {}

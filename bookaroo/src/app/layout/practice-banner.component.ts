import { Component } from '@angular/core';

// The yellow strip that honestly says this is only practice.
@Component({
  selector: 'app-practice-banner',
  standalone: true,
  template: `
    <p class="bg-amber px-4 py-1.5 text-center text-sm font-medium text-ink">
      🧪 Practice mode: nothing is really saved yet.
    </p>
  `,
})
export class PracticeBannerComponent {}

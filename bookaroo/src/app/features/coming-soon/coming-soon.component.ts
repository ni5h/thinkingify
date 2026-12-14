import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

// A friendly page for the parts of Bookaroo we haven't built yet.
// The words on it come from app.routes.ts, so one page works for all of them.
@Component({
  selector: 'app-coming-soon',
  standalone: true,
  template: `
    <section class="mx-auto mt-10 max-w-md rounded-2xl border border-cloud bg-white p-8 text-center shadow-sm">
      <div class="text-5xl" aria-hidden="true">{{ page['emoji'] }}</div>
      <h1 class="mt-3 font-display text-2xl text-ink">{{ page['title'] }}</h1>
      <p class="mt-2 text-muted">{{ page['blurb'] }}</p>
      <p class="mt-4 inline-block rounded-full bg-moss-tint px-3 py-1 text-sm text-moss-dark">Coming soon</p>
    </section>
  `,
})
export default class ComingSoonComponent {
  readonly page = inject(ActivatedRoute).snapshot.data;
}

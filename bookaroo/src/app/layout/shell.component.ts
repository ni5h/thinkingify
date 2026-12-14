import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ChangesService } from '../core/data/changes.service';
import { SessionService } from '../core/session/session.service';
import { ActivityPanelComponent } from './activity-panel.component';
import { PracticeBannerComponent } from './practice-banner.component';
import { SidebarComponent } from './sidebar.component';

// How often to check if another student did something, in milliseconds.
const LOOK_AGAIN_EVERY = 30_000;

// 🏠 The frame of the whole app: the menu on the left, the page in the middle,
// and the activity panel on the right. <router-outlet> is the magic spot in the
// middle, where whichever page you picked gets shown.
//
// On a phone there isn't room for three columns, so the menu hides behind a
// "Menu" button and the activity panel moves underneath the page.
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterLink, RouterOutlet, SidebarComponent, ActivityPanelComponent, PracticeBannerComponent],
  template: `
    <app-practice-banner class="z-30 block lg:sticky lg:top-0" />

    <!-- The top bar, only on small screens -->
    <header class="flex items-center justify-between border-b border-cloud bg-paper px-4 py-3 lg:hidden">
      <a routerLink="/" class="flex items-center gap-2">
        <span class="text-xl">📚</span>
        <span class="font-display text-lg text-ink">Bookaroo</span>
      </a>
      <button
        type="button"
        class="rounded-xl border border-cloud px-3 py-1.5 text-sm text-ink"
        [attr.aria-expanded]="menuOpen()"
        (click)="menuOpen.set(true)">
        ☰ Menu
      </button>
    </header>

    <!-- The pop-out menu, only on small screens -->
    @if (menuOpen()) {
      <div class="fixed inset-0 z-40 bg-ink/40 lg:hidden" (click)="menuOpen.set(false)"></div>
      <aside class="fixed inset-y-0 left-0 z-50 w-64 max-w-[85%] overflow-y-auto bg-paper lg:hidden">
        <button
          type="button"
          class="absolute right-3 top-4 rounded-lg px-2 py-1 text-muted"
          aria-label="Close menu"
          (click)="menuOpen.set(false)">
          ✕
        </button>
        <app-sidebar (navigated)="menuOpen.set(false)" />
      </aside>
    }

    <div class="flex">
      <!-- Left column: the menu, on big screens -->
      <aside
        class="sticky hidden w-60 shrink-0 overflow-y-auto border-r border-cloud bg-paper lg:block"
        [class]="session.practising() ? 'top-8 h-[calc(100vh-2rem)]' : 'top-0 h-screen'">
        <app-sidebar />
      </aside>

      <div class="min-w-0 flex-1 xl:flex">
        <!-- Middle column: the page you're on -->
        <main class="min-w-0 flex-1 animate-slideUp px-5 pb-10">
          <router-outlet />
        </main>

        <!-- Right column: what's happening -->
        <aside class="px-5 pb-10 xl:w-80 xl:shrink-0 xl:pl-0 xl:pt-10">
          <app-activity-panel />
        </aside>
      </div>
    </div>
  `,
})
export default class ShellComponent {
  readonly session = inject(SessionService);

  // Is the phone menu open right now?
  readonly menuOpen = signal(false);

  constructor() {
    // Another student might ask for a swap while you're looking at a page, so
    // look again now and then. Don't bother while this tab is hidden.
    const changes = inject(ChangesService);
    const lookAgain = () => {
      if (!document.hidden) changes.changed();
    };
    const timer = setInterval(lookAgain, LOOK_AGAIN_EVERY);
    document.addEventListener('visibilitychange', lookAgain);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', lookAgain);
    });
  }
}

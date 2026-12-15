import { Component, inject, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../core/session/session.service';
import { AvatarComponent } from '../shared/avatar.component';
import { NAV_SECTIONS } from './nav-items';

// The menu on the left. It draws itself from the list in nav-items.ts.
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AvatarComponent],
  template: `
    <div class="flex h-full flex-col px-4 py-5">
      <a routerLink="/" class="group flex items-center gap-2 px-2" (click)="navigated.emit()">
        <span class="text-2xl">📚</span>
        <span class="font-display text-xl text-ink transition-colors group-hover:text-moss">Bookaroo</span>
      </a>

      <nav class="mt-2 flex-1" aria-label="Main menu">
        @for (section of sections; track section.heading) {
          <h2 class="mt-4 mb-1 px-2 font-mono text-xs uppercase tracking-wide text-muted">{{ section.heading }}</h2>
          @for (item of section.items; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="!border-moss bg-moss/10 !text-ink"
              [routerLinkActiveOptions]="{ exact: item.path === '/' }"
              class="flex items-center gap-3 rounded-r-xl border-l-4 border-transparent px-3 py-2 text-sm font-medium text-muted transition-colors hover:border-moss/40 hover:bg-cloud/60 hover:text-ink"
              (click)="navigated.emit()">
              <span aria-hidden="true">{{ item.emoji }}</span>
              <span>{{ item.label }}</span>
            </a>
          }
        }
      </nav>

      @if (session.current(); as student) {
        <div class="mt-3 flex items-center gap-2 rounded-xl bg-white px-2 py-1.5">
          <app-avatar [animal]="student.avatar" [colour]="student.avatarColour" [extra]="student.avatarExtra" [name]="student.name" />
          <span class="min-w-0 flex-1 truncate text-sm text-ink">{{ student.name }}</span>
          <button type="button" class="text-xs text-moss hover:underline" (click)="switchStudent()">Switch</button>
        </div>
      }

      <p class="mt-2 px-2 font-hand text-lg text-muted">Designed by Neo</p>
      <p class="px-2 text-xs text-muted">Part of the Thinkingify family</p>
    </div>
  `,
})
export class SidebarComponent {
  readonly sections = NAV_SECTIONS;
  readonly session = inject(SessionService);
  private readonly router = inject(Router);

  // Tells the frame "someone clicked a menu item", so the phone menu can close.
  readonly navigated = output<void>();

  // Pick someone else: another child in your family, or another pretend student.
  switchStudent(): void {
    const next = this.session.practising() ? '/sign-in' : '/family';
    this.session.leave();
    this.navigated.emit();
    this.router.navigateByUrl(next);
  }
}

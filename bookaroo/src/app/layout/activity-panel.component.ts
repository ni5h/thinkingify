import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExchangesRepository } from '../core/data/exchanges.repository';
import { StatsService } from '../core/data/stats.service';
import { Badge, BADGES } from '../core/domain/achievements';
import { BookarooNotification, ExchangeView, LeaderboardRow } from '../core/models/exchange.model';
import { SessionService } from '../core/session/session.service';

// The panel on the right. It shows what's happening in Bookaroo right now.
@Component({
  selector: 'app-activity-panel',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="space-y-4">
      <section class="rounded-2xl border border-cloud bg-white p-4 shadow-sm" aria-label="My Pending Requests">
        <h2 class="font-display text-base text-ink">🔁 My Pending Requests</h2>
        <ul class="mt-1 space-y-2">
          @for (line of attention(); track line) {
            <li><a routerLink="/exchanges" class="text-sm text-ink hover:text-moss">{{ line }}</a></li>
          } @empty {
            <li class="text-sm text-muted">No swap requests yet.</li>
          }
        </ul>
      </section>

      <section class="rounded-2xl border border-cloud bg-white p-4 shadow-sm" aria-label="Notifications">
        <h2 class="font-display text-base text-ink">🔔 Notifications</h2>
        <ul class="mt-1 space-y-2">
          @for (note of latestNotes(); track note.id) {
            <li class="text-sm text-ink">{{ note.text }}</li>
          } @empty {
            <li class="text-sm text-muted">Nothing new right now.</li>
          }
        </ul>
      </section>

      <section class="rounded-2xl border border-cloud bg-white p-4 shadow-sm" aria-label="Reading Achievements">
        <h2 class="font-display text-base text-ink">🏅 Reading Achievements</h2>
        @if (earned().length) {
          <p class="mt-1 flex flex-wrap gap-2 text-sm text-ink">
            @for (badge of earned(); track badge.name) {
              <span class="rounded-full bg-amber/30 px-2 py-0.5">{{ badge.emoji }} {{ badge.name }}</span>
            }
          </p>
        } @else {
          <p class="mt-1 text-sm text-muted">Your badges will show up here.</p>
        }
      </section>

      <section class="rounded-2xl border border-cloud bg-white p-4 shadow-sm" aria-label="Top Book Exchangers">
        <h2 class="font-display text-base text-ink">🏆 Top Book Exchangers</h2>
        <ol class="mt-1 space-y-1">
          @for (row of leaders(); track row.student.id; let i = $index) {
            <li class="flex justify-between text-sm text-ink">
              <span>{{ i + 1 }}. <span aria-hidden="true">{{ row.student.avatar }}</span> {{ row.student.name }}</span>
              <span class="text-muted">{{ row.swaps }} {{ row.swaps === 1 ? 'swap' : 'swaps' }}</span>
            </li>
          } @empty {
            <li class="text-sm text-muted">No finished swaps yet.</li>
          }
        </ol>
      </section>
    </div>
  `,
})
export class ActivityPanelComponent {
  private readonly session = inject(SessionService);
  private readonly exchanges = inject(ExchangesRepository);

  private readonly views = signal<ExchangeView[]>([]);
  private readonly notes = signal<BookarooNotification[]>([]);
  readonly leaders = signal<LeaderboardRow[]>([]);
  readonly earned = signal<Badge[]>([]);
  private readonly stats = inject(StatsService);

  readonly latestNotes = computed(() => this.notes().slice(0, 5));

  // The swaps that need someone to do something.
  readonly attention = computed(() => {
    const myId = this.session.current()?.id ?? '';
    return this.views().flatMap(({ exchange: e, requestedBook, requester, owner }) => {
      const iAmOwner = e.ownerId === myId;
      const other = iAmOwner ? requester : owner;
      if (e.status === 'pending') {
        return [iAmOwner ? `${requester.name} wants to swap for ${requestedBook.title}.` : `Waiting for ${owner.name} to answer about ${requestedBook.title}.`];
      }
      if (['handover_pending', 'awaiting_confirmation'].includes(e.status) && !e.confirmedBy.includes(myId)) {
        return [`Got your book from ${other.name}? Please confirm.`];
      }
      return [];
    });
  });

  constructor() {
    effect(() => {
      this.exchanges.changes();
      const me = this.session.current();
      if (!me) return;
      untracked(() => {
        this.exchanges.listForStudent(me.id).then((list) => this.views.set([...list]));
        this.exchanges.notifications(me.id).then((list) => this.notes.set([...list]));
        this.exchanges.leaderboard().then((list) => this.leaders.set(list));
        this.stats.load(me.id).then((s) => this.earned.set(BADGES.filter((b) => b.earned(s))));
      });
    });
  }
}

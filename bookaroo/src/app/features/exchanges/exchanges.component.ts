import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ExchangesRepository } from '../../core/data/exchanges.repository';
import { ExchangeStatus, ExchangeView } from '../../core/models/exchange.model';
import { SessionService } from '../../core/session/session.service';
import { ExchangeCardComponent } from './exchange-card.component';

type TabName = 'Incoming' | 'Outgoing' | 'Accepted' | 'Completed';
const ACCEPTED_STATUSES: ExchangeStatus[] = ['handover_pending', 'awaiting_confirmation', 'disputed', 'cancelled'];
const REQUEST_STATUSES: ExchangeStatus[] = ['pending', 'declined', 'withdrawn'];

// All your swaps, sorted into four tabs.
@Component({
  selector: 'app-exchanges',
  standalone: true,
  imports: [ExchangeCardComponent],
  template: `
    <section class="pt-8">
      <h1 class="font-display text-3xl text-ink">My Exchanges</h1>

      <div class="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Kinds of swaps">
        @for (name of tabNames; track name) {
          <button
            type="button"
            role="tab"
            class="rounded-full px-4 py-1.5 text-sm transition"
            [class]="tab() === name ? 'bg-moss text-white' : 'bg-moss-tint text-moss-dark hover:bg-cloud'"
            [attr.aria-selected]="tab() === name"
            (click)="tab.set(name)">
            {{ name }} ({{ inTab(name).length }})
          </button>
        }
      </div>

      <div class="mt-5 space-y-4">
        @for (view of shown(); track view.exchange.id) {
          <app-exchange-card [view]="view" />
        } @empty {
          <p class="py-8 text-center text-muted">Nothing here yet. Find a book you like and ask for a swap!</p>
        }
      </div>
    </section>
  `,
})
export default class ExchangesComponent {
  private readonly session = inject(SessionService);
  private readonly exchanges = inject(ExchangesRepository);

  readonly tabNames: TabName[] = ['Incoming', 'Outgoing', 'Accepted', 'Completed'];
  readonly tab = signal<TabName>('Incoming');
  readonly views = signal<ExchangeView[]>([]);
  readonly shown = computed(() => this.inTab(this.tab()));

  constructor() {
    // Look again whenever something about the swaps changes.
    effect(() => {
      this.exchanges.changes();
      const me = this.session.current();
      if (me) untracked(() => this.exchanges.listForStudent(me.id).then((list) => this.views.set([...list])));
    });
  }

  inTab(name: TabName): ExchangeView[] {
    const myId = this.session.current()?.id;
    return this.views().filter(({ exchange: e }) => {
      if (name === 'Completed') return e.status === 'completed';
      if (name === 'Accepted') return ACCEPTED_STATUSES.includes(e.status);
      return REQUEST_STATUSES.includes(e.status) && (name === 'Incoming' ? e.ownerId === myId : e.requesterId === myId);
    });
  }
}

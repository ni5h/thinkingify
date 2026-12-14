import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ExchangesRepository } from '../../core/data/exchanges.repository';
import { allowedActions } from '../../core/domain/exchange-rules';
import { ExchangeView } from '../../core/models/exchange.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';

// Neo's idea: an "I Got My Book" button right on the Home page!
// It only shows up when one of your swaps is waiting for you to confirm.
@Component({
  selector: 'app-got-my-book',
  standalone: true,
  imports: [BookCoverComponent],
  template: `
    @if (message()) {
      <p class="mt-6 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark" role="status">{{ message() }}</p>
    }

    @if (waiting().length) {
      <section class="mt-6" aria-label="Did you get your book?">
        <h2 class="font-display text-xl text-ink">Did you get your book?</h2>
        <div class="mt-3 grid gap-3 md:grid-cols-2">
          @for (view of waiting(); track view.exchange.id) {
            <article class="flex items-center gap-3 rounded-2xl border border-cloud bg-white p-3 shadow-sm">
              <div class="w-16 shrink-0">
                <app-book-cover [title]="bookYouGet(view).title" [small]="true" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="line-clamp-2 text-sm font-semibold text-ink">{{ bookYouGet(view).title }}</p>
                <p class="text-xs text-muted">from {{ otherStudent(view).name }}</p>

                @if (asking() === view.exchange.id) {
                  <p class="mt-2 text-sm font-medium text-ink">Do you really have it in your hands?</p>
                  <div class="mt-1 flex flex-wrap gap-2">
                    <button type="button" class="rounded-xl bg-moss px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-moss-dark" (click)="confirm(view)">Yes, I'm sure</button>
                    <button type="button" class="rounded-xl border border-cloud px-3 py-1.5 text-sm text-ink" (click)="asking.set(null)">Go back</button>
                  </div>
                } @else {
                  <button type="button" class="mt-2 rounded-xl bg-moss px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark" (click)="asking.set(view.exchange.id)">I Got My Book</button>
                }
              </div>
            </article>
          }
        </div>
      </section>
    }
  `,
})
export class GotMyBookComponent {
  private readonly session = inject(SessionService);
  private readonly exchanges = inject(ExchangesRepository);

  private readonly views = signal<ExchangeView[]>([]);
  readonly asking = signal<string | null>(null);
  readonly message = signal('');

  private readonly myId = computed(() => this.session.current()?.id ?? '');

  // Only swaps the rules say this student is allowed to confirm right now.
  readonly waiting = computed(() => this.views().filter((v) => allowedActions(v.exchange, this.myId()).includes('confirm')));

  constructor() {
    effect(() => {
      this.exchanges.changes();
      const me = this.session.current();
      if (me) untracked(() => this.exchanges.listForStudent(me.id).then((list) => this.views.set([...list])));
    });
  }

  bookYouGet(view: ExchangeView) {
    return view.exchange.requesterId === this.myId() ? view.requestedBook : view.offeredBook;
  }

  otherStudent(view: ExchangeView) {
    return view.exchange.requesterId === this.myId() ? view.owner : view.requester;
  }

  async confirm(view: ExchangeView): Promise<void> {
    this.asking.set(null);
    const otherAlreadyConfirmed = view.exchange.confirmedBy.length === 1;
    const name = this.otherStudent(view).name;
    const result = await this.exchanges.act(view.exchange.id, this.myId(), 'confirm');
    if (!result.ok) {
      this.message.set(result.message);
    } else if (otherAlreadyConfirmed) {
      this.message.set(`Swap complete! Enjoy your new book. 🎉`);
    } else {
      this.message.set(`Thanks! Now we're waiting for ${name} to say they got their book too.`);
    }
  }
}

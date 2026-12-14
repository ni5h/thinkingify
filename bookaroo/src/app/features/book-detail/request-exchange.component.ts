import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { ExchangesRepository } from '../../core/data/exchanges.repository';
import { BookOnOffer } from '../../core/models/book.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';

// Asking for a swap, step by step: pick your book, check it, send it.
@Component({
  selector: 'app-request-exchange',
  standalone: true,
  imports: [RouterLink, BookCoverComponent],
  template: `
    @switch (step()) {
      @case ('start') {
        <button type="button" class="mt-5 rounded-xl bg-moss px-6 py-3 font-medium text-white shadow-sm transition hover:bg-moss-dark" (click)="start()">Request Exchange</button>
      }

      @case ('choose') {
        <section class="mt-5 rounded-2xl border border-cloud bg-white p-4">
          <h2 class="font-display text-lg text-ink">Which of your books will you offer?</h2>
          @if (myBooks().length) {
            <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              @for (mine of myBooks(); track mine.listing.id) {
                <button type="button" class="rounded-xl border-2 border-transparent p-1 text-left transition hover:border-moss" (click)="choose(mine)">
                  <app-book-cover [title]="mine.book.title" [author]="mine.book.author" />
                  <span class="mt-1 line-clamp-2 block text-sm font-semibold text-ink">{{ mine.book.title }}</span>
                </button>
              }
            </div>
          } @else {
            <p class="mt-2 text-sm text-muted">You need a book to offer first.</p>
            <a routerLink="/add-book" class="mt-2 inline-block text-sm font-semibold text-moss hover:underline">Add a Book</a>
          }
          <button type="button" class="mt-3 block text-sm text-muted hover:underline" (click)="step.set('start')">Go back</button>
        </section>
      }

      @case ('check') {
        <section class="mt-5 rounded-2xl border border-cloud bg-white p-4">
          <h2 class="font-display text-lg text-ink">Does this look right?</h2>
          <div class="mt-3 flex items-center gap-3">
            <div class="w-24 shrink-0">
              <p class="mb-1 text-xs text-muted">You give</p>
              <app-book-cover [title]="offered()!.book.title" [small]="true" />
            </div>
            <span class="text-2xl" aria-hidden="true">🔁</span>
            <div class="w-24 shrink-0">
              <p class="mb-1 text-xs text-muted">You get</p>
              <app-book-cover [title]="offer().book.title" [small]="true" />
            </div>
          </div>
          <p class="mt-3 text-sm text-muted">This swap is forever. If it happens, you keep the new book and {{ offer().owner.name }} keeps yours.</p>
          @if (problem()) {
            <p class="mt-3 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ problem() }}</p>
          }
          <div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark" (click)="send()">Send Request</button>
            <button type="button" class="rounded-xl border border-cloud px-5 py-2.5 text-sm text-ink" (click)="step.set('choose')">Go back</button>
          </div>
        </section>
      }

      @case ('sent') {
        <p class="mt-5 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark" role="status">
          Request sent! Now {{ offer().owner.name }} can say yes or no.
          <a routerLink="/exchanges" class="ml-1 font-semibold underline">See My Exchanges</a>
        </p>
      }
    }
  `,
})
export class RequestExchangeComponent {
  private readonly books = inject(BooksRepository);
  private readonly exchanges = inject(ExchangesRepository);
  private readonly session = inject(SessionService);

  readonly offer = input.required<BookOnOffer>();

  readonly step = signal<'start' | 'choose' | 'check' | 'sent'>('start');
  readonly myBooks = signal<BookOnOffer[]>([]);
  readonly offered = signal<BookOnOffer | null>(null);
  readonly problem = signal('');

  async start(): Promise<void> {
    const me = this.session.current();
    if (!me) return;
    const mine = await this.books.listMine(me.id);
    this.myBooks.set(mine.filter((o) => o.listing.status === 'available'));
    this.step.set('choose');
  }

  choose(mine: BookOnOffer): void {
    this.offered.set(mine);
    this.problem.set('');
    this.step.set('check');
  }

  async send(): Promise<void> {
    const me = this.session.current();
    const offered = this.offered();
    if (!me || !offered) return;
    const result = await this.exchanges.request(this.offer().listing.id, offered.listing.id, me.id);
    if (result.ok) {
      this.step.set('sent');
    } else {
      this.problem.set(result.message);
    }
  }
}

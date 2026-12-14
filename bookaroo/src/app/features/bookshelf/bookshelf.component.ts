import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { ExchangesRepository } from '../../core/data/exchanges.repository';
import { BookOnOffer } from '../../core/models/book.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';

// Your shelf: the books you added and the books you got in swaps.
@Component({
  selector: 'app-bookshelf',
  standalone: true,
  imports: [RouterLink, BookCoverComponent],
  template: `
    <section class="pt-8">
      <h1 class="font-display text-3xl text-ink">My Bookshelf</h1>
      @if (problem()) {
        <p class="mt-3 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ problem() }}</p>
      }
    </section>

    @for (shelf of shelves(); track shelf.heading) {
      <section class="mt-8" [attr.aria-label]="shelf.heading">
        <h2 class="font-display text-xl text-ink">{{ shelf.heading }}</h2>
        <div class="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5">
          @for (mine of shelf.books; track mine.listing.id) {
            <article>
              <a [routerLink]="['/books', mine.listing.id]" class="block transition hover:-translate-y-1">
                <app-book-cover [title]="mine.book.title" [author]="mine.book.author" />
                <h3 class="mt-2 line-clamp-2 text-sm font-semibold text-ink">{{ mine.book.title }}</h3>
              </a>
              <p class="text-xs text-muted">{{ statusWords(mine) }}</p>
              @if (mine.listing.status !== 'reserved') {
                <button type="button" class="mt-1 text-xs font-semibold text-moss hover:underline" (click)="toggle(mine)">
                  {{ mine.listing.status === 'available' ? 'Stop offering' : 'Offer for swap' }}
                </button>
              }
            </article>
          } @empty {
            <p class="col-span-full text-sm text-muted">{{ shelf.empty }}</p>
          }
        </div>
      </section>
    }
  `,
})
export default class BookshelfComponent {
  private readonly session = inject(SessionService);
  private readonly books = inject(BooksRepository);
  private readonly exchanges = inject(ExchangesRepository);

  readonly mine = signal<BookOnOffer[]>([]);
  readonly problem = signal('');

  readonly shelves = computed(() => [
    { heading: 'My Listed Books', books: this.mine().filter((o) => !o.listing.receivedInExchange), empty: 'Add a book to get started!' },
    { heading: "Books I've Received", books: this.mine().filter((o) => o.listing.receivedInExchange), empty: 'Books you get in swaps will show up here.' },
  ]);

  constructor() {
    effect(() => {
      this.exchanges.changes();
      const me = this.session.current();
      if (me) untracked(() => this.books.listMine(me.id).then((list) => this.mine.set(list)));
    });
  }

  statusWords({ listing }: BookOnOffer): string {
    if (listing.status === 'reserved') return 'In a swap right now';
    return listing.status === 'available' ? 'Up for a swap' : 'Not offered';
  }

  async toggle({ listing }: BookOnOffer): Promise<void> {
    const me = this.session.current();
    if (!me) return;
    const result = await this.books.setListed(listing.id, me.id, listing.status !== 'available');
    this.problem.set(result.ok ? '' : result.message);
  }
}

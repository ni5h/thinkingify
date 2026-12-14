import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { BookOnOffer, CATEGORIES } from '../../core/models/book.model';
import { BookCardComponent } from '../../shared/book-card.component';

// Every book that's up for a swap, with a search box and category buttons.
@Component({
  selector: 'app-discover',
  standalone: true,
  imports: [FormsModule, BookCardComponent],
  template: `
    <section class="pt-8">
      <h1 class="font-display text-3xl text-ink">Discover Books</h1>
      <input class="mt-4 w-full rounded-xl border border-cloud bg-white px-3 py-2.5 focus:border-moss focus:outline-none" placeholder="Search by book title or author" aria-label="Search books" [(ngModel)]="query" />

      <div class="mt-3 flex flex-wrap gap-2">
        @for (name of filterNames; track name) {
          <button
            type="button"
            class="rounded-full px-4 py-1.5 text-sm transition"
            [class]="category() === name ? 'bg-moss text-white' : 'bg-moss-tint text-moss-dark hover:bg-cloud'"
            [attr.aria-pressed]="category() === name"
            (click)="category.set(name)">
            {{ name }}
          </button>
        }
      </div>
    </section>

    <section class="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5">
      @for (offer of shown(); track offer.listing.id) {
        <app-book-card [offer]="offer" />
      } @empty {
        @if (loaded()) {
          <p class="col-span-full py-8 text-center text-muted">No books match that. Try a different word or category!</p>
        }
      }
    </section>
  `,
})
export default class DiscoverComponent {
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly filterNames: string[] = ['All', ...CATEGORIES];
  readonly query = signal(this.params.get('q') ?? '');
  readonly category = signal(this.filterNames.includes(this.params.get('category') ?? '') ? this.params.get('category')! : 'All');
  readonly offers = signal<BookOnOffer[]>([]);
  readonly loaded = signal(false);

  readonly shown = computed(() => {
    const words = this.query().trim().toLowerCase();
    return this.offers().filter(
      ({ book }) =>
        (this.category() === 'All' || book.category === this.category()) &&
        (book.title.toLowerCase().includes(words) || book.author.toLowerCase().includes(words)),
    );
  });

  constructor() {
    inject(BooksRepository).listOffers().then((list) => {
      this.offers.set(list);
      this.loaded.set(true);
    });
  }
}

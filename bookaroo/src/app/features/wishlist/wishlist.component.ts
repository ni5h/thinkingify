import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { WishlistRepository } from '../../core/data/wishlist.repository';
import { Book } from '../../core/models/book.model';
import { WishView } from '../../core/models/wishlist.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';

// 💙 The books you're hoping to find. When someone offers one, you get a message.
@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [FormsModule, RouterLink, BookCoverComponent],
  template: `
    <section class="pt-8">
      <h1 class="font-display text-3xl text-ink">My Wishlist</h1>
      <p class="mt-1 text-muted">Looking for a book? Add it here, and we'll tell you when someone offers it.</p>

      <form class="mt-4 flex flex-wrap gap-2" (ngSubmit)="search()">
        <input class="min-w-0 flex-1 basis-56 rounded-xl border border-cloud bg-white px-3 py-2.5 focus:border-moss focus:outline-none" name="title" placeholder="Book title" aria-label="Book title" [(ngModel)]="title" />
        <button type="submit" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark">Find it</button>
      </form>

      @if (message()) {
        <p class="mt-4 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark" role="status">{{ message() }}</p>
      }

      @if (results().length) {
        <div class="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4" aria-label="Search results">
          @for (book of results(); track book.id) {
            <article>
              <app-book-cover [title]="book.title" [author]="book.author" />
              <p class="mt-2 line-clamp-2 text-sm font-semibold text-ink">{{ book.title }}</p>
              <button type="button" class="mt-1 text-sm font-semibold text-moss hover:underline" (click)="add(book)">💙 Add to Wishlist</button>
            </article>
          }
        </div>
      }
    </section>

    <section class="mt-10" aria-label="Books I'm hoping for">
      <h2 class="font-display text-xl text-ink">Books I'm hoping for ({{ wishes().length }})</h2>
      <div class="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5">
        @for (wish of wishes(); track wish.book.id) {
          <article>
            <app-book-cover [title]="wish.book.title" [author]="wish.book.author" />
            <h3 class="mt-2 line-clamp-2 text-sm font-semibold text-ink">{{ wish.book.title }}</h3>
            @if (wish.iOwnIt) {
              <p class="text-xs text-moss-dark">You have this book now! 🎉</p>
            } @else if (wish.offers.length) {
              <p class="text-xs text-moss-dark">Available now!</p>
              <a [routerLink]="['/books', wish.offers[0].listing.id]" class="text-xs font-semibold text-moss hover:underline">See it</a>
            } @else {
              <p class="text-xs text-muted">Nobody is offering it yet.</p>
            }
            <button type="button" class="mt-1 block text-xs text-muted hover:underline" (click)="remove(wish)">Remove</button>
          </article>
        } @empty {
          <p class="col-span-full text-sm text-muted">Your wishlist is empty. Search for a book above to add one!</p>
        }
      </div>
    </section>
  `,
})
export default class WishlistComponent {
  private readonly session = inject(SessionService);
  private readonly books = inject(BooksRepository);
  private readonly wishlist = inject(WishlistRepository);

  readonly title = signal('');
  readonly results = signal<Book[]>([]);
  readonly message = signal('');
  readonly wishes = signal<WishView[]>([]);
  private busy = false;

  constructor() {
    effect(() => {
      this.wishlist.changes();
      const me = this.session.current();
      if (me) untracked(() => this.wishlist.list().then((list) => this.wishes.set(list)));
    });
  }

  async search(): Promise<void> {
    if (!this.title().trim()) {
      this.results.set([]);
      this.message.set('Please type a book title first.');
      return;
    }
    const found = await this.books.searchCatalogue(this.title());
    this.results.set(found);
    this.message.set(found.length ? '' : "We couldn't find that book. Check the spelling and try again!");
  }

  async add(book: Book): Promise<void> {
    if (this.busy) return; // ignore a second click while the first is working
    this.busy = true;
    const result = await this.wishlist.add(book.id);
    this.busy = false;
    if (result.ok) {
      this.message.set(`${book.title} is on your wishlist! 💙`);
      this.results.set([]);
      this.title.set('');
    } else {
      this.message.set(result.message);
    }
  }

  async remove(wish: WishView): Promise<void> {
    const result = await this.wishlist.remove(wish.book.id);
    this.message.set(result.ok ? `${wish.book.title} is off your wishlist.` : result.message);
  }
}

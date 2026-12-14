import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { WishlistRepository } from '../../core/data/wishlist.repository';
import { BookOnOffer, CATEGORIES } from '../../core/models/book.model';
import { SessionService } from '../../core/session/session.service';
import { BookCarouselComponent } from '../../shared/book-carousel.component';
import { GotMyBookComponent } from './got-my-book.component';

// The home screen: a hello, a search box, and rows of books to explore.
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, BookCarouselComponent, GotMyBookComponent],
  template: `
    <section class="pt-8">
      <h1 class="font-display text-3xl text-ink sm:text-4xl">Hello, {{ session.current()?.name }}!</h1>
      <p class="mt-1 text-muted">What book would you like to discover today?</p>

      <form class="mt-4 flex flex-wrap gap-2" (ngSubmit)="search()">
        <input class="min-w-0 flex-1 basis-56 rounded-xl border border-cloud bg-white px-3 py-2.5 focus:border-moss focus:outline-none" name="q" placeholder="Search by book title or author" aria-label="Search books" [(ngModel)]="query" />
        <button type="submit" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark">Search</button>
        <a routerLink="/add-book" class="rounded-xl border border-moss bg-white px-5 py-2.5 text-sm font-medium text-moss transition hover:bg-moss-tint">➕ Quick Add</a>
      </form>
    </section>

    <app-got-my-book />

    <section class="mt-6" aria-label="Explore by categories">
      <h2 class="font-display text-xl text-ink">Explore by Categories</h2>
      <div class="mt-3 flex flex-wrap gap-2">
        @for (category of categories; track category) {
          <a routerLink="/discover" [queryParams]="{ category }" class="rounded-full bg-moss-tint px-4 py-1.5 text-sm text-moss-dark transition hover:bg-cloud">{{ category }}</a>
        }
      </div>
    </section>

    <app-book-carousel heading="Recently Added Books" [offers]="offers()" />
    <app-book-carousel heading="Popular Books in My School" [offers]="popular()" />
    <app-book-carousel heading="Books Recommended for Me" [offers]="recommended()" />

    <app-book-carousel heading="My Wishlist" [offers]="wishOffers()" emptyText="When someone offers a book from your wishlist, it will show up here." />
    <a routerLink="/wishlist" class="mt-1 inline-block text-sm font-semibold text-moss hover:underline">Go to My Wishlist</a>
  `,
})
export default class HomeComponent {
  readonly session = inject(SessionService);
  private readonly books = inject(BooksRepository);
  private readonly router = inject(Router);

  readonly categories = CATEGORIES;
  readonly query = signal('');
  readonly offers = signal<BookOnOffer[]>([]);
  readonly popular = signal<BookOnOffer[]>([]);
  readonly wishOffers = signal<BookOnOffer[]>([]);

  // Books from other students, in the categories of the books you own first.
  readonly recommended = computed(() => {
    const me = this.session.current()?.id;
    const mine = new Set(this.offers().filter((o) => o.owner.id === me).map((o) => o.book.category));
    const others = this.offers().filter((o) => o.owner.id !== me);
    return [...others].sort((a, b) => Number(mine.has(b.book.category)) - Number(mine.has(a.book.category)));
  });

  constructor() {
    this.books.listOffers().then((list) => this.offers.set(list));
    this.books.listPopular().then((list) => this.popular.set(list));
    const me = this.session.current();
    if (me) inject(WishlistRepository).list(me.id).then((wishes) => this.wishOffers.set(wishes.flatMap((w) => w.offers)));
  }

  search(): void {
    this.router.navigate(['/discover'], { queryParams: { q: this.query().trim() || null } });
  }
}

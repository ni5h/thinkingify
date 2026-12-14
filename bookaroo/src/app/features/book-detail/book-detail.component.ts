import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { WishlistRepository } from '../../core/data/wishlist.repository';
import { BookOnOffer } from '../../core/models/book.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';
import { RequestExchangeComponent } from './request-exchange.component';

// The page for one book: its cover, what it's about, and who owns it.
@Component({
  selector: 'app-book-detail',
  standalone: true,
  imports: [RouterLink, BookCoverComponent, RequestExchangeComponent],
  template: `
    @if (offer(); as o) {
      <article class="flex flex-col gap-6 pt-8 sm:flex-row">
        <div class="w-48 shrink-0 self-center sm:w-60 sm:self-start">
          <app-book-cover [title]="o.book.title" [author]="o.book.author" [large]="true" />
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="font-display text-3xl text-ink">{{ o.book.title }}</h1>
          <p class="mt-1 text-muted">by {{ o.book.author }}</p>

          <div class="mt-3 flex flex-wrap gap-2">
            <span class="rounded-full bg-moss-tint px-3 py-1 text-sm text-moss-dark">{{ o.book.category }}</span>
            <span class="rounded-full bg-amber/40 px-3 py-1 text-sm text-ink">{{ statusWords() }}</span>
          </div>

          <p class="mt-4 text-ink">{{ o.book.description }}</p>

          <div class="mt-5 flex items-center gap-3 rounded-2xl border border-cloud bg-white p-4">
            <span class="text-3xl" aria-hidden="true">{{ o.owner.avatar }}</span>
            <div>
              <p class="text-sm text-muted">Owned by</p>
              <p class="font-semibold text-ink">{{ o.owner.name }} · Class {{ o.owner.className }}{{ o.owner.section }}</p>
            </div>
          </div>

          @if (isMine()) {
            <p class="mt-5 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark">This is your book! Other students can ask to swap for it.</p>
          } @else if (o.listing.status === 'available') {
            <app-request-exchange [offer]="o" />
            <button type="button" class="mt-3 block text-sm font-semibold text-moss hover:underline" (click)="toggleWish(o)">{{ wished() ? '💙 On your wishlist (remove)' : '💙 Add to Wishlist' }}</button>
          } @else {
            <p class="mt-5 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark">This book isn't up for a swap right now.</p>
            <button type="button" class="mt-3 block text-sm font-semibold text-moss hover:underline" (click)="toggleWish(o)">{{ wished() ? '💙 On your wishlist (remove)' : '💙 Add to Wishlist' }}</button>
          }
          @if (wishProblem()) {
            <p class="mt-2 text-sm text-moss-dark" role="status">{{ wishProblem() }}</p>
          }
        </div>
      </article>
    } @else if (loaded()) {
      <section class="mx-auto mt-10 max-w-md rounded-2xl border border-cloud bg-white p-8 text-center shadow-sm">
        <div class="text-5xl" aria-hidden="true">🔎</div>
        <h1 class="mt-3 font-display text-2xl text-ink">We couldn't find that book</h1>
        <a routerLink="/discover" class="mt-3 inline-block text-moss hover:underline">Back to Discover Books</a>
      </section>
    }
  `,
})
export default class BookDetailComponent {
  private readonly session = inject(SessionService);

  readonly offer = signal<BookOnOffer | null>(null);
  readonly loaded = signal(false);
  readonly wished = signal(false);
  readonly wishProblem = signal('');
  private busy = false;
  private readonly wishlist = inject(WishlistRepository);
  readonly isMine = computed(() => this.offer()?.owner.id === this.session.current()?.id);
  readonly statusWords = computed(() => (this.offer()?.listing.status === 'available' ? 'Available' : 'Not available right now'));

  constructor() {
    const books = inject(BooksRepository);
    // Watch the web address, so jumping from one book to another updates the page.
    inject(ActivatedRoute).paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      books.getOffer(params.get('id') ?? '').then((found) => {
        this.offer.set(found);
        this.wishProblem.set('');
        this.loaded.set(true);
        if (found) this.wishlist.has(found.book.id).then((yes) => this.wished.set(yes));
      });
    });
  }

  async toggleWish(o: BookOnOffer): Promise<void> {
    if (this.busy) return; // ignore a second click while the first is working
    this.busy = true;
    const wasWished = this.wished();
    const result = await (wasWished ? this.wishlist.remove(o.book.id) : this.wishlist.add(o.book.id));
    if (result.ok) this.wished.set(!wasWished);
    this.wishProblem.set(result.ok ? '' : result.message);
    this.busy = false;
  }
}

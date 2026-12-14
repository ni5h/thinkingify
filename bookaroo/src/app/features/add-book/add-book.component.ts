import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BooksRepository } from '../../core/data/books.repository';
import { Book } from '../../core/models/book.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';

// Adding a book is simple on purpose: type the title, pick the right one, done.
// Bookaroo fills in the author, the category and the cover by itself.
@Component({
  selector: 'app-add-book',
  standalone: true,
  imports: [FormsModule, RouterLink, BookCoverComponent],
  template: `
    <section class="mx-auto max-w-2xl pt-8">
      <h1 class="font-display text-3xl text-ink">Add a Book</h1>
      <p class="mt-1 text-muted">Type the title and we'll find the cover for you.</p>

      <form class="mt-4 flex flex-wrap gap-2" (ngSubmit)="search()">
        <input class="min-w-0 flex-1 basis-56 rounded-xl border border-cloud bg-white px-3 py-2.5 focus:border-moss focus:outline-none" name="title" placeholder="Book title" aria-label="Book title" [(ngModel)]="title" />
        <button type="submit" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark">Find it</button>
      </form>

      @if (message(); as m) {
        <p class="mt-4 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark" role="status">
          {{ m }}
          @if (added()) {
            <a routerLink="/discover" class="ml-1 font-semibold underline">See it in Discover Books</a>
          }
        </p>
      }

      @if (results().length) {
        <h2 class="mt-6 font-display text-lg text-ink">Which one is yours?</h2>
        <div class="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          @for (book of results(); track book.id) {
            <button
              type="button"
              class="rounded-xl border-2 p-2 text-left transition"
              [class]="chosen()?.id === book.id ? 'border-moss bg-moss-tint' : 'border-transparent hover:border-cloud'"
              [attr.aria-pressed]="chosen()?.id === book.id"
              (click)="choose(book)">
              <app-book-cover [title]="book.title" [author]="book.author" />
              <span class="mt-2 line-clamp-2 block text-sm font-semibold text-ink">{{ book.title }}</span>
            </button>
          }
        </div>

        <button
          type="button"
          class="mt-5 rounded-xl bg-moss px-6 py-3 font-medium text-white shadow-sm transition hover:bg-moss-dark disabled:opacity-50"
          [disabled]="!chosen()"
          (click)="add()">
          Add Book
        </button>
      }
    </section>
  `,
})
export default class AddBookComponent {
  private readonly books = inject(BooksRepository);
  private readonly session = inject(SessionService);

  readonly title = signal('');
  readonly results = signal<Book[]>([]);
  readonly chosen = signal<Book | null>(null);
  readonly message = signal('');
  readonly added = signal(false);

  async search(): Promise<void> {
    this.chosen.set(null);
    this.added.set(false);
    if (!this.title().trim()) {
      this.results.set([]);
      this.message.set('Please type a book title first.');
      return;
    }
    const found = await this.books.searchCatalogue(this.title());
    this.results.set(found);
    if (found.length === 1) this.chosen.set(found[0]);
    this.message.set(found.length ? '' : "We couldn't find that book. Check the spelling and try again!");
  }

  choose(book: Book): void {
    this.chosen.set(book);
    this.message.set('');
    this.added.set(false);
  }

  async add(): Promise<void> {
    const book = this.chosen();
    const me = this.session.current();
    if (!book || !me) return;

    const result = await this.books.addToShelf(book.id, me.id);
    if (result.ok) {
      this.message.set(`${book.title} is now up for a swap! (Practice mode: it disappears when you refresh.)`);
      this.added.set(true);
      this.results.set([]);
      this.chosen.set(null);
      this.title.set('');
    } else {
      this.added.set(false);
      this.message.set(result.reason === 'duplicate' ? "You've already added this book." : "We couldn't find that book. Please try again!");
    }
  }
}

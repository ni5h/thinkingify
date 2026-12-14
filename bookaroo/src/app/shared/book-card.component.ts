import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookOnOffer } from '../core/models/book.model';
import { BookCoverComponent } from './book-cover.component';

// One book you can click: the cover with its title and author underneath.
@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [RouterLink, BookCoverComponent],
  template: `
    <a [routerLink]="['/books', offer().listing.id]" class="block transition hover:-translate-y-1">
      <app-book-cover [title]="offer().book.title" [author]="offer().book.author" />
      <h3 class="mt-2 line-clamp-2 text-sm font-semibold text-ink">{{ offer().book.title }}</h3>
      <p class="truncate text-xs text-muted">{{ offer().book.author }}</p>
    </a>
  `,
})
export class BookCardComponent {
  readonly offer = input.required<BookOnOffer>();
}

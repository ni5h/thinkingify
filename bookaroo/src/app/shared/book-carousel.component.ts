import { Component, ElementRef, input, viewChild } from '@angular/core';
import { BookOnOffer } from '../core/models/book.model';
import { BookCardComponent } from './book-card.component';

// A row of books that slides sideways, with arrows on big screens.
@Component({
  selector: 'app-book-carousel',
  standalone: true,
  imports: [BookCardComponent],
  template: `
    <section class="mt-8" [attr.aria-label]="heading()">
      <div class="flex items-center justify-between">
        <h2 class="font-display text-xl text-ink">{{ heading() }}</h2>
        @if (offers().length) {
          <div class="hidden gap-1 sm:flex">
            <button type="button" class="h-8 w-8 rounded-full border border-cloud bg-white text-ink hover:border-moss" [attr.aria-label]="'Scroll ' + heading() + ' left'" (click)="slide(-1)">‹</button>
            <button type="button" class="h-8 w-8 rounded-full border border-cloud bg-white text-ink hover:border-moss" [attr.aria-label]="'Scroll ' + heading() + ' right'" (click)="slide(1)">›</button>
          </div>
        }
      </div>
      @if (offers().length) {
        <div #track class="mt-3 flex gap-4 overflow-x-auto scroll-smooth pb-3 pt-1">
          @for (offer of offers(); track offer.listing.id) {
            <app-book-card class="w-32 shrink-0 sm:w-36" [offer]="offer" />
          }
        </div>
      } @else {
        <p class="mt-3 text-sm text-muted">{{ emptyText() }}</p>
      }
    </section>
  `,
})
export class BookCarouselComponent {
  readonly heading = input.required<string>();
  readonly offers = input.required<BookOnOffer[]>();
  readonly emptyText = input('No books here yet.');

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  slide(direction: number): void {
    this.track()?.nativeElement.scrollBy({ left: direction * 480 });
  }
}

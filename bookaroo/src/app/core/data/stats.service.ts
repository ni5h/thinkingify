import { inject, Injectable } from '@angular/core';
import { Stats } from '../domain/achievements';
import { BooksRepository } from './books.repository';
import { ExchangesRepository } from './exchanges.repository';
import { WishlistRepository } from './wishlist.repository';

// Counts up a student's books, swaps and wishes for their profile and badges.
@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly books = inject(BooksRepository);
  private readonly exchanges = inject(ExchangesRepository);
  private readonly wishlist = inject(WishlistRepository);

  async load(studentId: string): Promise<Stats> {
    const [mine, swaps, wishes] = await Promise.all([
      this.books.listMine(studentId),
      this.exchanges.listForStudent(studentId),
      this.wishlist.list(studentId),
    ]);
    return {
      listed: mine.filter((o) => o.listing.status !== 'unlisted' && !o.listing.receivedInExchange).length,
      received: mine.filter((o) => o.listing.receivedInExchange).length,
      swaps: swaps.filter((v) => v.exchange.status === 'completed').length,
      wishes: wishes.length,
    };
  }
}

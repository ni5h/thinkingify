import { inject, Injectable } from '@angular/core';
import { WishView } from '../../models/wishlist.model';
import { BooksRepository } from '../books.repository';
import { WishlistRepository, WishlistResult } from '../wishlist.repository';
import { CATALOGUE } from './catalogue';
import { MockStore } from './mock-store';

@Injectable()
export class MockWishlistRepository extends WishlistRepository {
  private readonly store = inject(MockStore);
  private readonly books = inject(BooksRepository);

  readonly changes = this.store.version.asReadonly();

  async list(studentId: string): Promise<WishView[]> {
    const offers = await this.books.listOffers();
    const mine = await this.books.listMine(studentId);
    return this.store.wishlist
      .filter((w) => w.studentId === studentId)
      .flatMap((wish) => {
        const book = CATALOGUE.find((b) => b.id === wish.bookId);
        if (!book) return [];
        return [{
          book,
          offers: offers.filter((o) => o.book.id === book.id && o.owner.id !== studentId),
          iOwnIt: mine.some((o) => o.book.id === book.id),
        }];
      });
  }

  async has(studentId: string, bookId: string): Promise<boolean> {
    return this.store.wishlist.some((w) => w.studentId === studentId && w.bookId === bookId);
  }

  async add(studentId: string, bookId: string): Promise<WishlistResult> {
    if (!CATALOGUE.some((b) => b.id === bookId)) return { ok: false, message: "We couldn't find that book." };
    if (await this.has(studentId, bookId)) return { ok: false, message: 'That book is already on your wishlist.' };
    const mine = await this.books.listMine(studentId);
    if (mine.some((o) => o.book.id === bookId)) return { ok: false, message: 'You already have this book!' };

    this.store.wishlist.unshift({ studentId, bookId, createdAt: new Date().toISOString() });
    this.store.changed();
    return { ok: true };
  }

  async remove(studentId: string, bookId: string): Promise<void> {
    const at = this.store.wishlist.findIndex((w) => w.studentId === studentId && w.bookId === bookId);
    if (at >= 0) this.store.wishlist.splice(at, 1);
    this.store.changed();
  }
}

import { Injectable, signal } from '@angular/core';
import { Listing } from '../../models/book.model';
import { BookarooNotification, Exchange } from '../../models/exchange.model';
import { WishlistItem } from '../../models/wishlist.model';
import { CATALOGUE } from './catalogue';

// Which pretend student is offering which book, newest first.
const STARTING_SHELF: [bookId: string, ownerId: string][] = [
  ['b1', 's1'], ['b3', 's2'], ['b20', 's3'], ['b5', 's4'], ['b14', 's5'], ['b12', 's1'],
  ['b8', 's2'], ['b18', 's3'], ['b10', 's4'], ['b23', 's5'], ['b16', 's1'], ['b7', 's2'],
  ['b21', 's3'], ['b11', 's4'], ['b9', 's5'], ['b6', 's1'], ['b17', 's2'], ['b24', 's3'],
];

// Swaps that are already happening when practice mode starts, so every pretend
// student sees the "I Got My Book" button straight away.
// [book wanted, its owner, book offered, the student who asked]
const STARTING_SWAPS: [string, string, string, string][] = [
  ['b16', 's1', 'b24', 's3'], // Aarav and Tara
  ['b8', 's2', 'b11', 's4'],  // Meher and Rohan
  ['b12', 's1', 'b14', 's5'], // Aarav and Zoya
];

// The pretend database: everything lives here until you refresh the page.
@Injectable({ providedIn: 'root' })
export class MockStore {
  readonly listings: Listing[] = STARTING_SHELF.map(([bookId, ownerId], i) => ({
    id: `l${i + 1}`,
    bookId,
    ownerId,
    status: 'available',
  }));
  readonly exchanges: Exchange[] = [];
  readonly notifications: BookarooNotification[] = [];
  readonly wishlist: WishlistItem[] = [];

  private idCounter = STARTING_SHELF.length;
  readonly version = signal(0);

  constructor() {
    for (const [requestedBook, ownerId, offeredBook, requesterId] of STARTING_SWAPS) {
      const requested = this.listings.find((l) => l.bookId === requestedBook && l.ownerId === ownerId)!;
      const offered = this.listings.find((l) => l.bookId === offeredBook && l.ownerId === requesterId)!;
      requested.status = 'reserved';
      offered.status = 'reserved';
      this.exchanges.push({
        id: this.newId('e'),
        requesterId,
        ownerId,
        requestedListingId: requested.id,
        offeredListingId: offered.id,
        status: 'handover_pending',
        createdAt: new Date().toISOString(),
        confirmedBy: [],
      });
    }
  }

  newId(prefix: string): string {
    return `${prefix}${++this.idCounter}`;
  }

  changed(): void {
    this.version.update((v) => v + 1);
  }

  titleOf(listing: Listing): string {
    return CATALOGUE.find((b) => b.id === listing.bookId)?.title ?? 'That book';
  }

  listing(id: string): Listing | undefined {
    return this.listings.find((l) => l.id === id);
  }

  notify(recipientId: string, text: string): void {
    this.notifications.unshift({ id: this.newId('n'), recipientId, text, createdAt: new Date().toISOString() });
  }

  // 💙 When an owner chooses to offer a book, tell EVERY student who wished
  // for it. Nobody has to wait in a queue.
  announceListed(listing: Listing): void {
    const title = this.titleOf(listing);
    for (const wish of this.wishlist) {
      if (wish.bookId === listing.bookId && wish.studentId !== listing.ownerId) {
        this.notify(wish.studentId, `Good news! ${title} from your wishlist is now up for a swap.`);
      }
    }
  }

  // Closes every waiting request that involves these books, kindly.
  closeRequestsFor(listingIds: string[], keepOpenId: string | null, peopleToSkip: string[], message: (title: string) => string): void {
    for (const exchange of this.exchanges) {
      if (exchange.status !== 'pending' || exchange.id === keepOpenId) continue;
      const hitId = [exchange.requestedListingId, exchange.offeredListingId].find((id) => listingIds.includes(id));
      const hit = hitId ? this.listing(hitId) : undefined;
      if (!hit) continue;

      const note = message(this.titleOf(hit));
      exchange.status = 'declined';
      exchange.closedNote = note;
      for (const person of [exchange.requesterId, exchange.ownerId]) {
        if (!peopleToSkip.includes(person)) this.notify(person, note);
      }
    }
  }
}

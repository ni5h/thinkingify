import { Signal } from '@angular/core';
import { WishView } from '../models/wishlist.model';

export type WishlistResult = { ok: true } | { ok: false; message: string };

// The app's helper for wishlists. Screens only ever talk to this.
export abstract class WishlistRepository {
  // Goes up by one every time anything changes, so screens know to look again.
  abstract readonly changes: Signal<number>;

  abstract list(): Promise<WishView[]>;
  abstract has(bookId: string): Promise<boolean>;
  abstract add(bookId: string): Promise<WishlistResult>;
  abstract remove(bookId: string): Promise<WishlistResult>;
}

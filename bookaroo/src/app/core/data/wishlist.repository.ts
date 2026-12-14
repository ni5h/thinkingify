import { Signal } from '@angular/core';
import { WishView } from '../models/wishlist.model';

export type WishlistResult = { ok: true } | { ok: false; message: string };

// The app's helper for wishlists. Screens only ever talk to this.
export abstract class WishlistRepository {
  // Goes up by one every time anything changes, so screens know to look again.
  abstract readonly changes: Signal<number>;

  abstract list(studentId: string): Promise<WishView[]>;
  abstract has(studentId: string, bookId: string): Promise<boolean>;
  abstract add(studentId: string, bookId: string): Promise<WishlistResult>;
  abstract remove(studentId: string, bookId: string): Promise<void>;
}

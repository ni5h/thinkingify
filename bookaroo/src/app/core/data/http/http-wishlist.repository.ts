import { inject, Injectable } from '@angular/core';
import { WishView } from '../../models/wishlist.model';
import { ChangesService } from '../changes.service';
import { WishlistRepository, WishlistResult } from '../wishlist.repository';
import { ApiClient } from './api-client.service';

@Injectable()
export class HttpWishlistRepository extends WishlistRepository {
  private readonly api = inject(ApiClient);
  readonly changes = inject(ChangesService).version;

  list(): Promise<WishView[]> {
    return this.api.read('/me/wishlist');
  }

  async has(bookId: string): Promise<boolean> {
    return (await this.list()).some((wish) => wish.book.id === bookId);
  }

  add(bookId: string): Promise<WishlistResult> {
    return this.api.write('PUT', `/me/wishlist/${encodeURIComponent(bookId)}`);
  }

  remove(bookId: string): Promise<WishlistResult> {
    return this.api.write('DELETE', `/me/wishlist/${encodeURIComponent(bookId)}`);
  }
}

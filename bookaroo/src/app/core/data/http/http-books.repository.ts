import { inject, Injectable } from '@angular/core';
import { Book, BookOnOffer } from '../../models/book.model';
import { BooksRepository, BooksResult } from '../books.repository';
import { ApiClient, isNotFound } from './api-client.service';

@Injectable()
export class HttpBooksRepository extends BooksRepository {
  private readonly api = inject(ApiClient);

  listOffers(): Promise<BookOnOffer[]> {
    return this.api.read('/books/offers');
  }

  listPopular(): Promise<BookOnOffer[]> {
    return this.api.read('/books/popular');
  }

  listMine(): Promise<BookOnOffer[]> {
    return this.api.read('/me/books');
  }

  async getOffer(listingId: string): Promise<BookOnOffer | null> {
    try {
      return await this.api.read<BookOnOffer>(`/books/offers/${encodeURIComponent(listingId)}`);
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  searchCatalogue(title: string): Promise<Book[]> {
    return this.api.read('/books/catalogue', { title: title.trim().slice(0, 100) });
  }

  addToShelf(bookId: string): Promise<BooksResult> {
    return this.api.write('POST', '/me/books', { bookId });
  }

  setListed(listingId: string, listed: boolean): Promise<BooksResult> {
    return this.api.write('PATCH', `/me/books/${encodeURIComponent(listingId)}`, { listed });
  }
}

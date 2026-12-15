import { Book, BookOnOffer } from '../models/book.model';

// Did it work? If not, there's a friendly message to show.
export type BooksResult = { ok: true } | { ok: false; message: string };

// The app's helper for finding books. Screens only ever talk to this.
export abstract class BooksRepository {
  abstract listOffers(): Promise<BookOnOffer[]>;  // newest first
  abstract listPopular(): Promise<BookOnOffer[]>; // most wanted first
  abstract listMine(): Promise<BookOnOffer[]>;    // everything the signed-in student owns
  abstract getOffer(listingId: string): Promise<BookOnOffer | null>;
  abstract searchCatalogue(title: string): Promise<Book[]>;
  abstract addToShelf(bookId: string): Promise<BooksResult>;
  abstract setListed(listingId: string, listed: boolean): Promise<BooksResult>;
}

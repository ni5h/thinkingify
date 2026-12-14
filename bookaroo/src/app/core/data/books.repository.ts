import { Book, BookOnOffer } from '../models/book.model';

// What can go wrong when adding a book, or the new copy when it works.
export type AddToShelfResult = { ok: true; offer: BookOnOffer } | { ok: false; reason: 'duplicate' | 'not-found' };
export type SetListedResult = { ok: true } | { ok: false; message: string };

// The app's helper for finding books. Screens only ever talk to this.
export abstract class BooksRepository {
  abstract listOffers(): Promise<BookOnOffer[]>;  // newest first
  abstract listPopular(): Promise<BookOnOffer[]>; // most wanted first
  abstract listMine(studentId: string): Promise<BookOnOffer[]>; // everything this student owns
  abstract getOffer(listingId: string): Promise<BookOnOffer | null>;
  abstract searchCatalogue(title: string): Promise<Book[]>;
  abstract addToShelf(bookId: string, ownerId: string): Promise<AddToShelfResult>;
  abstract setListed(listingId: string, studentId: string, listed: boolean): Promise<SetListedResult>;
}

import { Book, BookOnOffer } from './book.model';

// One book that one student is hoping to find.
export interface WishlistItem {
  studentId: string;
  bookId: string;
  createdAt: string;
}

// Everything a screen needs to show one wished-for book.
export interface WishView {
  book: Book;
  offers: BookOnOffer[]; // copies other students are offering right now
  iOwnIt: boolean;       // true if you already have a copy
}

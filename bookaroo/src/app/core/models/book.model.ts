import { PublicStudent } from './student.model';

// The shelves in the school library. Add a word here to make a new category.
export const CATEGORIES = ['Adventure', 'Fantasy', 'Mystery', 'Funny', 'Animals', 'Science', 'Real Life'] as const;
export type Category = (typeof CATEGORIES)[number];

// A Book is the story itself, like "Matilda". Lots of kids could own a copy.
export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  category: Category;
}

// A Listing is ONE real copy of a book that belongs to one student.
// "unlisted" = they own it but aren't offering it.
// "available" = anyone can ask to swap for it.
// "reserved" = a swap is happening, so nobody else can ask.
export interface Listing {
  id: string;
  bookId: string;
  ownerId: string;
  status: 'unlisted' | 'available' | 'reserved';
  receivedInExchange?: string; // set when this copy came from a finished swap
}

// Everything a screen needs to show one copy that's up for a swap.
export interface BookOnOffer {
  listing: Listing;
  book: Book;
  owner: PublicStudent;
}

import { Book } from './book.model';
import { PublicStudent } from './student.model';

// The steps a swap can be on.
export type ExchangeStatus =
  | 'pending'               // asked, waiting for the owner to answer
  | 'handover_pending'      // owner said yes, time to meet and swap books
  | 'awaiting_confirmation' // one student has said they got their book
  | 'completed'             // both got their books, and the owners changed
  | 'declined'              // the owner said no, or the book got swapped
  | 'withdrawn'             // the student who asked took it back
  | 'cancelled'             // both students agreed to stop
  | 'disputed';             // someone reported a problem, a teacher will help

export interface Exchange {
  id: string;
  requesterId: string;        // the student who asked
  ownerId: string;            // the student who owned the book they asked for
  requestedListingId: string; // the book the requester wants
  offeredListingId: string;   // the book the requester gives
  status: ExchangeStatus;
  createdAt: string;
  completedAt?: string;
  confirmedBy: string[];      // who has said "I received my book"
  cancelRequestedBy?: string; // who asked to cancel
  closedNote?: string;        // the kind message when a request closes
}

// Everything a screen needs to show one swap.
export interface ExchangeView {
  exchange: Exchange;
  requestedBook: Book;
  offeredBook: Book;
  requester: PublicStudent;
  owner: PublicStudent;
}

export interface BookarooNotification {
  id: string;
  recipientId: string;
  text: string;
  createdAt: string;
}

export interface LeaderboardRow {
  student: PublicStudent;
  swaps: number;
}

import { inject, Injectable } from '@angular/core';
import { Book, BookOnOffer, Listing } from '../../models/book.model';
import { AddToShelfResult, BooksRepository, SetListedResult } from '../books.repository';
import { StudentsRepository } from '../students.repository';
import { CATALOGUE } from './catalogue';
import { MockStore } from './mock-store';

// The books the pretend school wants most, most wanted first.
const MOST_WANTED = ['b3', 'b1', 'b18', 'b12', 'b5', 'b20', 'b14', 'b10'];

@Injectable()
export class MockBooksRepository extends BooksRepository {
  private readonly students = inject(StudentsRepository);
  private readonly store = inject(MockStore);

  async listOffers(): Promise<BookOnOffer[]> {
    return this.toOffers(this.store.listings.filter((l) => l.status === 'available'));
  }

  async listPopular(): Promise<BookOnOffer[]> {
    const offers = await this.listOffers();
    return offers
      .filter((o) => MOST_WANTED.includes(o.book.id))
      .sort((a, b) => MOST_WANTED.indexOf(a.book.id) - MOST_WANTED.indexOf(b.book.id));
  }

  async listMine(studentId: string): Promise<BookOnOffer[]> {
    return this.toOffers(this.store.listings.filter((l) => l.ownerId === studentId));
  }

  async getOffer(listingId: string): Promise<BookOnOffer | null> {
    const listing = this.store.listing(listingId);
    return listing ? (await this.toOffers([listing]))[0] ?? null : null;
  }

  async searchCatalogue(title: string): Promise<Book[]> {
    const wanted = title.trim().toLowerCase();
    return wanted ? CATALOGUE.filter((b) => b.title.toLowerCase().includes(wanted)) : [];
  }

  async addToShelf(bookId: string, ownerId: string): Promise<AddToShelfResult> {
    if (!CATALOGUE.some((b) => b.id === bookId)) return { ok: false, reason: 'not-found' };
    if (this.store.listings.some((l) => l.bookId === bookId && l.ownerId === ownerId)) return { ok: false, reason: 'duplicate' };

    const listing: Listing = { id: this.store.newId('l'), bookId, ownerId, status: 'available' };
    this.store.listings.unshift(listing);
    this.store.announceListed(listing);
    this.store.changed();
    return { ok: true, offer: (await this.toOffers([listing]))[0] };
  }

  // Only a book's current owner can choose to offer it or stop offering it.
  async setListed(listingId: string, studentId: string, listed: boolean): Promise<SetListedResult> {
    const listing = this.store.listing(listingId);
    if (!listing || listing.ownerId !== studentId) return { ok: false, message: 'Only the owner can change this book.' };
    if (listing.status === 'reserved') return { ok: false, message: 'This book is in the middle of a swap.' };

    const wasOffered = listing.status === 'available';
    listing.status = listed ? 'available' : 'unlisted';
    if (listed && !wasOffered) this.store.announceListed(listing);
    if (!listed) {
      this.store.closeRequestsFor([listing.id], null, [studentId], (title) => `Sorry, ${title} is no longer up for a swap.`);
    }
    this.store.changed();
    return { ok: true };
  }

  // Joins each copy up with its book details and its owner.
  private async toOffers(listings: Listing[]): Promise<BookOnOffer[]> {
    const students = await this.students.list();
    return listings.flatMap((listing) => {
      const book = CATALOGUE.find((b) => b.id === listing.bookId);
      const owner = students.find((s) => s.id === listing.ownerId);
      return book && owner ? [{ listing, book, owner }] : [];
    });
  }
}

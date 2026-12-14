import { inject, Injectable } from '@angular/core';
import { allowedActions, ExchangeAction, requestProblem } from '../../domain/exchange-rules';
import { BookarooNotification, Exchange, ExchangeView, LeaderboardRow } from '../../models/exchange.model';
import { ExchangeResult, ExchangesRepository } from '../exchanges.repository';
import { StudentsRepository } from '../students.repository';
import { CATALOGUE } from './catalogue';
import { MockStore } from './mock-store';

@Injectable()
export class MockExchangesRepository extends ExchangesRepository {
  private readonly store = inject(MockStore);
  private readonly students = inject(StudentsRepository);

  readonly changes = this.store.version.asReadonly();

  async listForStudent(studentId: string): Promise<ExchangeView[]> {
    const all = await this.students.list();
    return this.store.exchanges
      .filter((e) => e.requesterId === studentId || e.ownerId === studentId)
      .flatMap((exchange) => {
        const requestedBook = this.bookOf(exchange.requestedListingId);
        const offeredBook = this.bookOf(exchange.offeredListingId);
        const requester = all.find((s) => s.id === exchange.requesterId);
        const owner = all.find((s) => s.id === exchange.ownerId);
        return requestedBook && offeredBook && requester && owner ? [{ exchange, requestedBook, offeredBook, requester, owner }] : [];
      });
  }

  async request(requestedListingId: string, offeredListingId: string, requesterId: string): Promise<ExchangeResult> {
    const requested = this.store.listing(requestedListingId);
    const offered = this.store.listing(offeredListingId);
    const alreadyAsked = this.store.exchanges.some(
      (e) => e.status === 'pending' && e.requesterId === requesterId && e.requestedListingId === requestedListingId,
    );
    const problem = requestProblem(requested, offered, requesterId, alreadyAsked);
    if (problem) return { ok: false, message: problem };

    const exchange: Exchange = {
      id: this.store.newId('e'),
      requesterId,
      ownerId: requested!.ownerId,
      requestedListingId,
      offeredListingId,
      status: 'pending',
      createdAt: new Date().toISOString(),
      confirmedBy: [],
    };
    this.store.exchanges.unshift(exchange);
    this.store.notify(exchange.ownerId, `${await this.nameOf(requesterId)} sent you a swap request for ${this.store.titleOf(requested!)}.`);
    this.store.changed();
    return { ok: true };
  }

  async act(exchangeId: string, studentId: string, action: ExchangeAction): Promise<ExchangeResult> {
    const exchange = this.store.exchanges.find((e) => e.id === exchangeId);
    if (!exchange || !allowedActions(exchange, studentId).includes(action)) {
      return { ok: false, message: "You can't do that right now." };
    }
    const requested = this.store.listing(exchange.requestedListingId);
    const offered = this.store.listing(exchange.offeredListingId);
    if (!requested || !offered) return { ok: false, message: "We couldn't find those books." };

    const me = await this.nameOf(studentId);
    const otherId = studentId === exchange.ownerId ? exchange.requesterId : exchange.ownerId;
    const other = await this.nameOf(otherId);
    const wanted = this.store.titleOf(requested);

    switch (action) {
      case 'accept': {
        const stillFree = requested.status === 'available' && offered.status === 'available' && requested.ownerId === exchange.ownerId && offered.ownerId === exchange.requesterId;
        if (!stillFree) return { ok: false, message: 'One of these books is not available any more.' };
        requested.status = 'reserved';
        offered.status = 'reserved';
        exchange.status = 'handover_pending';
        // Neo's rule: everyone else waiting for these books gets a kind message.
        this.store.closeRequestsFor([requested.id, offered.id], exchange.id, [exchange.ownerId, exchange.requesterId], (title) => `Sorry, ${title} just got swapped!`);
        this.store.notify(otherId, `${me} said yes to swapping ${wanted}! Meet at a place your school has said is OK.`);
        this.store.notify(studentId, `You said yes to ${other}. Meet at a place your school has said is OK.`);
        break;
      }
      case 'decline':
        exchange.status = 'declined';
        exchange.closedNote = `${me} said no thanks this time.`;
        this.store.notify(otherId, `${me} said no thanks to swapping ${wanted}.`);
        this.store.notify(studentId, `You said no thanks to ${other}.`);
        break;
      case 'withdraw':
        exchange.status = 'withdrawn';
        exchange.closedNote = `${me} took this request back.`;
        this.store.notify(otherId, `${me} took back their request for ${wanted}.`);
        break;
      case 'confirm':
        exchange.confirmedBy.push(studentId);
        if (exchange.confirmedBy.length === 2) {
          this.finishSwap(exchange, requested.id, offered.id);
          this.store.notify(studentId, `Swap complete with ${other}! Enjoy your new book.`);
          this.store.notify(otherId, `Swap complete with ${me}! Enjoy your new book.`);
        } else {
          exchange.status = 'awaiting_confirmation';
          this.store.notify(otherId, `${me} got their book. Did you get yours? Please confirm.`);
        }
        break;
      case 'ask-cancel':
        exchange.cancelRequestedBy = studentId;
        this.store.notify(otherId, `${me} asked to cancel your swap.`);
        break;
      case 'agree-cancel':
        requested.status = 'available';
        offered.status = 'available';
        exchange.status = 'cancelled';
        exchange.cancelRequestedBy = undefined;
        exchange.closedNote = 'You both agreed to cancel. Nobody swapped any books.';
        this.store.notify(otherId, `${me} agreed to cancel. Your books are available again.`);
        this.store.notify(studentId, `You cancelled the swap with ${other}. Your books are available again.`);
        break;
      case 'keep-going':
        exchange.cancelRequestedBy = undefined;
        this.store.notify(otherId, `${me} wants to keep the swap going.`);
        break;
      case 'report':
        exchange.status = 'disputed';
        exchange.cancelRequestedBy = undefined;
        this.store.notify(otherId, `${me} reported a problem with your swap. A teacher will help.`);
        this.store.notify(studentId, 'Thanks for telling us. A teacher will help with this swap.');
        break;
    }
    this.store.changed();
    return { ok: true };
  }

  async notifications(studentId: string): Promise<BookarooNotification[]> {
    return this.store.notifications.filter((n) => n.recipientId === studentId);
  }

  // Counts finished swaps only. Just listing books doesn't get you on the board.
  async leaderboard(): Promise<LeaderboardRow[]> {
    const all = await this.students.list();
    return all
      .map((student) => ({
        student,
        swaps: this.store.exchanges.filter((e) => e.status === 'completed' && (e.requesterId === student.id || e.ownerId === student.id)).length,
      }))
      .filter((row) => row.swaps > 0)
      .sort((a, b) => b.swaps - a.swaps);
  }

  // ⭐ The most important moment in Bookaroo! Both books change owner together
  // in one step, so one can never move without the other.
  private finishSwap(exchange: Exchange, requestedId: string, offeredId: string): void {
    const requested = this.store.listing(requestedId)!;
    const offered = this.store.listing(offeredId)!;

    requested.ownerId = exchange.requesterId;
    offered.ownerId = exchange.ownerId;
    for (const book of [requested, offered]) {
      book.status = 'unlisted'; // the new owner chooses if and when to offer it again
      book.receivedInExchange = exchange.id;
    }
    exchange.status = 'completed';
    exchange.completedAt = new Date().toISOString();
  }

  private bookOf(listingId: string) {
    const listing = this.store.listing(listingId);
    return CATALOGUE.find((b) => b.id === listing?.bookId);
  }

  private async nameOf(studentId: string): Promise<string> {
    return (await this.students.list()).find((s) => s.id === studentId)?.name ?? 'Someone';
  }
}

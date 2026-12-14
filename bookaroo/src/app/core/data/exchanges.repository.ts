import { Signal } from '@angular/core';
import { ExchangeAction } from '../domain/exchange-rules';
import { BookarooNotification, ExchangeView, LeaderboardRow } from '../models/exchange.model';

export type ExchangeResult = { ok: true } | { ok: false; message: string };

// The app's helper for swaps. Screens only ever talk to this.
export abstract class ExchangesRepository {
  // Goes up by one every time anything changes, so screens know to look again.
  abstract readonly changes: Signal<number>;

  abstract listForStudent(studentId: string): Promise<ExchangeView[]>;
  abstract request(requestedListingId: string, offeredListingId: string, requesterId: string): Promise<ExchangeResult>;
  abstract act(exchangeId: string, studentId: string, action: ExchangeAction): Promise<ExchangeResult>;
  abstract notifications(studentId: string): Promise<BookarooNotification[]>;
  abstract leaderboard(): Promise<LeaderboardRow[]>;
}

import { inject, Injectable } from '@angular/core';
import { ExchangeAction } from '../../domain/exchange-rules';
import { BookarooNotification, ExchangeView, LeaderboardRow } from '../../models/exchange.model';
import { ChangesService } from '../changes.service';
import { ExchangeResult, ExchangesRepository } from '../exchanges.repository';
import { ApiClient } from './api-client.service';

@Injectable()
export class HttpExchangesRepository extends ExchangesRepository {
  private readonly api = inject(ApiClient);
  readonly changes = inject(ChangesService).version;

  listMine(): Promise<ExchangeView[]> {
    return this.api.read('/me/exchanges');
  }

  request(requestedListingId: string, offeredListingId: string): Promise<ExchangeResult> {
    return this.api.write('POST', '/exchanges', { requestedListingId, offeredListingId });
  }

  act(exchangeId: string, action: ExchangeAction): Promise<ExchangeResult> {
    return this.api.write('POST', `/exchanges/${encodeURIComponent(exchangeId)}/actions`, { action });
  }

  notifications(): Promise<BookarooNotification[]> {
    return this.api.read('/me/notifications');
  }

  leaderboard(): Promise<LeaderboardRow[]> {
    return this.api.read('/leaderboard');
  }
}

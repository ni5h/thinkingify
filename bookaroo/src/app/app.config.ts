import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';
import { BooksRepository } from './core/data/books.repository';
import { ExchangesRepository } from './core/data/exchanges.repository';
import { MockBooksRepository } from './core/data/mock/mock-books.repository';
import { MockExchangesRepository } from './core/data/mock/mock-exchanges.repository';
import { MockWishlistRepository } from './core/data/mock/mock-wishlist.repository';
import { WishlistRepository } from './core/data/wishlist.repository';
import { MockStudentsRepository } from './core/data/mock/mock-students.repository';
import { StudentsRepository } from './core/data/students.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
    // Pretend data for now. Real data will plug in right here later.
    { provide: StudentsRepository, useClass: MockStudentsRepository },
    { provide: BooksRepository, useClass: MockBooksRepository },
    { provide: ExchangesRepository, useClass: MockExchangesRepository },
    { provide: WishlistRepository, useClass: MockWishlistRepository },
  ],
};

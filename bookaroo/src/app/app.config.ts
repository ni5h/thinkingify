import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { BooksRepository } from './core/data/books.repository';
import { ExchangesRepository } from './core/data/exchanges.repository';
import { HttpBooksRepository } from './core/data/http/http-books.repository';
import { HttpExchangesRepository } from './core/data/http/http-exchanges.repository';
import { HttpWishlistRepository } from './core/data/http/http-wishlist.repository';
import { WishlistRepository } from './core/data/wishlist.repository';
import { HttpStudentsRepository } from './core/data/http/http-students.repository';
import { practiceStudentInterceptor } from './core/data/http/practice-student.interceptor';
import { StudentsRepository } from './core/data/students.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([practiceStudentInterceptor])),
    // Where the information comes from: Bookaroo's server.
    { provide: StudentsRepository, useClass: HttpStudentsRepository },
    { provide: BooksRepository, useClass: HttpBooksRepository },
    { provide: ExchangesRepository, useClass: HttpExchangesRepository },
    { provide: WishlistRepository, useClass: HttpWishlistRepository },
  ],
};

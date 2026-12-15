import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, Observable, timeout } from 'rxjs';
import { SessionService } from '../../session/session.service';
import { ChangesService } from '../changes.service';

export const CANT_REACH = "Bookaroo can't reach its server right now. Please try again in a moment.";
const LONGEST_WAIT = 20_000;

export type WriteResult<T> = { ok: true; data: T } | { ok: false; message: string };

// ☎️ How the app talks to Bookaroo's server. Every question goes through here,
// so there's one place that notices when the server isn't answering.
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly changes = inject(ChangesService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  // True when the last question didn't get a proper answer.
  readonly unreachable = signal(false);

  // Asks for information. If it fails, the banner shows and the error is passed
  // on, so a screen never mistakes "no answer" for "nothing found".
  async read<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    try {
      const data = await this.send(this.http.get<T>(`/api${path}`, { params }));
      this.unreachable.set(false);
      return data;
    } catch (error) {
      if (this.session.current() && isNotAllowed(error)) {
        // Signed out somewhere else, or no longer approved. Show the right page.
        this.session.leave();
        this.router.navigateByUrl('/family');
      } else {
        this.unreachable.set(!isNotFound(error) && !isNotAllowed(error));
      }
      throw error;
    }
  }

  // Changes something. The server has the final say, and if it says no it
  // sends back a friendly reason to show.
  async write<T = void>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<WriteResult<T>> {
    try {
      const data = await this.send(this.http.request<T>(method, `/api${path}`, { body }));
      this.unreachable.set(false);
      return { ok: true, data };
    } catch (error) {
      const reason = error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500 ? error.error?.detail : null;
      return { ok: false, message: typeof reason === 'string' ? reason : CANT_REACH };
    } finally {
      // Even after a "no", because it usually means the screen is out of date.
      this.changes.changed();
    }
  }

  private send<T>(request: Observable<T>): Promise<T> {
    return firstValueFrom(request.pipe(timeout(LONGEST_WAIT)));
  }
}

function isNotAllowed(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
}

export function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}

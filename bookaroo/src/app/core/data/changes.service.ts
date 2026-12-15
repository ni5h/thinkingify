import { Injectable, signal } from '@angular/core';

// 🔔 Goes up by one whenever something might have changed, so screens know to
// look again. That happens after you do something, and every so often in case
// another student did something.
@Injectable({ providedIn: 'root' })
export class ChangesService {
  private readonly count = signal(0);
  readonly version = this.count.asReadonly();

  changed(): void {
    this.count.update((v) => v + 1);
  }
}

import { Component, inject } from '@angular/core';
import { ApiClient, CANT_REACH } from '../core/data/http/api-client.service';

// Shows up only when Bookaroo's server isn't answering.
@Component({
  selector: 'app-connection-banner',
  standalone: true,
  template: `
    @if (api.unreachable()) {
      <p class="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-xl bg-ink px-4 py-3 text-center text-sm font-medium text-white shadow-lg" role="alert">🔌 {{ message }}</p>
    }
  `,
})
export class ConnectionBannerComponent {
  readonly api = inject(ApiClient);
  readonly message = CANT_REACH;
}

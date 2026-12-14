import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConnectionBannerComponent } from './layout/connection-banner.component';

// The very top of the app. It just shows whichever route we're on.
// The frame you actually see lives in layout/shell.component.ts.
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ConnectionBannerComponent],
  template: `<router-outlet /><app-connection-banner />`,
})
export class AppComponent {}

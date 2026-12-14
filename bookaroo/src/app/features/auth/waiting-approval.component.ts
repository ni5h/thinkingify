import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthFrameComponent } from './auth-frame.component';

// What a student sees until their school says yes. They can't get in yet.
@Component({
  selector: 'app-waiting-approval',
  standalone: true,
  imports: [RouterLink, AuthFrameComponent],
  template: `
    <app-auth-frame>
      <div class="text-center">
        <div class="text-5xl" aria-hidden="true">⏳</div>
        <h1 class="mt-3 font-display text-xl text-ink">Waiting for your school</h1>
        <p class="mt-2 text-sm text-muted">Your school needs to say yes before you can join Bookaroo. This keeps everyone here safe.</p>
        <p class="mt-2 text-sm text-muted">This is practice mode, so no real account was made.</p>
        <a routerLink="/sign-in" class="mt-4 inline-block text-sm text-moss hover:underline">Back to sign in</a>
      </div>
    </app-auth-frame>
  `,
})
export default class WaitingApprovalComponent {}

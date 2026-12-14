import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthFrameComponent } from './auth-frame.component';

// The form a new student fills in to ask to join Bookaroo.
// In practice mode, nothing typed here is kept.
@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthFrameComponent],
  template: `
    <app-auth-frame>
      <h1 class="font-display text-xl text-ink">Join Bookaroo</h1>

      <form class="mt-4 space-y-3" (ngSubmit)="submit()">
        <label class="block text-sm text-ink">
          Your name
          <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="name" autocomplete="off" [(ngModel)]="name" />
        </label>
        <label class="block text-sm text-ink">
          School
          <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="school" autocomplete="off" [(ngModel)]="school" />
        </label>
        <div class="grid grid-cols-2 gap-3">
          <label class="block text-sm text-ink">
            Class
            <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="className" autocomplete="off" [(ngModel)]="className" />
          </label>
          <label class="block text-sm text-ink">
            Section
            <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="section" autocomplete="off" [(ngModel)]="section" />
          </label>
        </div>
        <button type="submit" class="w-full rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark">Ask to join</button>
      </form>

      @if (notice()) {
        <p class="mt-3 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ notice() }}</p>
      }

      <a routerLink="/sign-in" class="mt-3 block text-center text-sm text-moss hover:underline">Back to sign in</a>
    </app-auth-frame>
  `,
})
export default class RegisterComponent {
  private readonly router = inject(Router);

  readonly name = signal('');
  readonly school = signal('');
  readonly className = signal('');
  readonly section = signal('');
  readonly notice = signal('');

  submit(): void {
    const filledIn = [this.name(), this.school(), this.className(), this.section()].every((v) => v.trim());
    if (!filledIn) {
      this.notice.set('Please fill in every box.');
      return;
    }
    this.router.navigateByUrl('/waiting-for-approval');
  }
}

import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { StudentsRepository } from '../../core/data/students.repository';
import { Student } from '../../core/models/student.model';
import { SessionService } from '../../core/session/session.service';
import { AuthFrameComponent } from './auth-frame.component';

// The front door of Bookaroo. You sign in with your name and your school,
// or pick a pretend student to try the app as.
@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthFrameComponent],
  template: `
    <app-auth-frame>
      <h1 class="font-display text-xl text-ink">Sign in</h1>

      <form class="mt-4 space-y-3" (ngSubmit)="submit()">
        <label class="block text-sm text-ink">
          Your name
          <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="name" autocomplete="off" [(ngModel)]="name" />
        </label>
        <label class="block text-sm text-ink">
          School
          <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="school" autocomplete="off" [(ngModel)]="school" />
        </label>
        <button type="submit" class="w-full rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark">Sign In</button>
      </form>

      @if (notice()) {
        <p class="mt-3 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ notice() }}</p>
      }

      <a routerLink="/register" class="mt-3 block text-center text-sm text-moss hover:underline">New here? Register</a>

      <hr class="my-5 border-cloud" />

      <h2 class="font-display text-base text-ink">Try it as a pretend student</h2>
      <p class="mt-1 text-xs text-muted">Click one, or type a name above with the school {{ students()[0]?.school }}.</p>
      <div class="mt-3 grid grid-cols-2 gap-2">
        @for (student of students(); track student.id) {
          <button
            type="button"
            class="rounded-xl border border-cloud px-3 py-2 text-left transition hover:border-moss hover:bg-moss-tint"
            (click)="tryAs(student)">
            <span class="block text-sm font-medium text-ink"><span aria-hidden="true">{{ student.avatar }}</span> {{ student.name }}</span>
            <span class="block text-xs text-muted">
              Class {{ student.className }}{{ student.section }}@if (student.status === 'waiting') { · not approved yet }
            </span>
          </button>
        }
      </div>
    </app-auth-frame>
  `,
})
export default class SignInComponent {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly name = signal('');
  readonly school = signal('');
  readonly notice = signal('');
  readonly students = signal<Student[]>([]);

  constructor() {
    inject(StudentsRepository).list().then((list) => this.students.set(list));
  }

  submit(): void {
    const name = this.name().trim().toLowerCase();
    const school = this.school().trim().toLowerCase();
    if (!name || !school) {
      this.notice.set('Please type your name and your school.');
      return;
    }
    const student = this.students().find(
      (s) => s.name.toLowerCase() === name && s.school.toLowerCase() === school,
    );
    if (student) {
      this.tryAs(student);
    } else {
      this.notice.set("We couldn't find you. Check your name and school, or pick a pretend student below.");
    }
  }

  tryAs(student: Student): void {
    this.router.navigateByUrl(this.session.signInAs(student) ? '/' : '/waiting-for-approval');
  }
}

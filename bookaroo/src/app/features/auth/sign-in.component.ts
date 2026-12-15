import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StudentsRepository } from '../../core/data/students.repository';
import { SessionInfo } from '../../core/models/account.model';
import { Student } from '../../core/models/student.model';
import { AccountService } from '../../core/session/account.service';
import { SessionService } from '../../core/session/session.service';
import { AuthFrameComponent } from './auth-frame.component';
import { GoogleButtonComponent } from './google-button.component';

// The front door of Bookaroo. A grown-up signs in with Google and then picks
// who's reading. In practice mode, you can also be a pretend student.
@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [FormsModule, AuthFrameComponent, GoogleButtonComponent],
  template: `
    <app-auth-frame>
      <h1 class="font-display text-xl text-ink">Welcome!</h1>
      <p class="mt-1 text-sm text-muted">Swap books with other kids at your school. Ask a parent or guardian to sign in for you.</p>

      @if (info(); as i) {
        <app-google-button class="mt-5 block" [clientId]="i.googleClientId" (signedIn)="withGoogle($event)" />
        <p class="mt-3 text-center text-xs text-muted">Already use Thinkingify? Pick the same Google account.</p>
      }

      @if (signingIn()) {
        <p class="mt-3 text-center text-sm text-muted" role="status">Signing in…</p>
      }
      @if (notice()) {
        <p class="mt-3 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ notice() }}</p>
      }

      @if (info()?.practiceMode) {
        <hr class="my-5 border-cloud" />
        <h2 class="font-display text-base text-ink">🧪 Try it as a pretend student</h2>

        <form class="mt-3 space-y-3" (ngSubmit)="submit()">
          <label class="block text-sm text-ink">
            Pretend name
            <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="name" autocomplete="off" [(ngModel)]="name" />
          </label>
          <label class="block text-sm text-ink">
            School
            <input class="mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none" name="school" autocomplete="off" [(ngModel)]="school" />
          </label>
          <button type="submit" class="w-full rounded-xl border border-moss bg-white px-5 py-2.5 text-sm font-medium text-moss transition hover:bg-moss-tint">Sign in to practice</button>
        </form>

        <p class="mt-4 text-xs text-muted">Or click one. Their school is {{ students()[0]?.school }}.</p>
        <div class="mt-2 grid grid-cols-2 gap-2">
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
      }
    </app-auth-frame>
  `,
})
export default class SignInComponent {
  private readonly session = inject(SessionService);
  private readonly account = inject(AccountService);
  private readonly pretend = inject(StudentsRepository);
  private readonly router = inject(Router);

  readonly info = signal<SessionInfo | null>(null);
  readonly name = signal('');
  readonly school = signal('');
  readonly notice = signal('');
  readonly signingIn = signal(false);
  readonly students = signal<Student[]>([]);

  constructor() {
    this.start();
  }

  async withGoogle(idToken: string): Promise<void> {
    if (this.signingIn()) return;
    this.signingIn.set(true);
    this.notice.set('');
    const result = await this.account.signInWithGoogle(idToken);
    this.signingIn.set(false);
    if (result.ok) this.router.navigateByUrl('/family');
    else this.notice.set(result.message);
  }

  submit(): void {
    const name = this.name().trim().toLowerCase();
    const school = this.school().trim().toLowerCase();
    if (!name || !school) {
      this.notice.set('Please type a pretend name and school.');
      return;
    }
    const student = this.students().find(
      (s) => s.name.toLowerCase() === name && s.school.toLowerCase() === school,
    );
    if (student) {
      this.tryAs(student);
    } else {
      this.notice.set("We couldn't find that pretend student. Pick one below.");
    }
  }

  tryAs(student: Student): void {
    this.router.navigateByUrl(this.session.signInAs(student) ? '/' : '/waiting-for-approval');
  }

  private async start(): Promise<void> {
    const info = await this.account.load();
    this.info.set(info);
    if (info.practiceMode) this.students.set(await this.pretend.list());
  }
}

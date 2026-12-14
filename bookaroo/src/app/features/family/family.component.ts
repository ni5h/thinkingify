import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Student } from '../../core/models/student.model';
import { AccountService } from '../../core/session/account.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { AuthFrameComponent } from '../auth/auth-frame.component';

const STATUS_NOTES: Record<Student['status'], string> = {
  approved: 'Ready to swap!',
  waiting: "Waiting for approval. We'll check and let them in soon.",
  declined: 'Not approved. Please get in touch with us if this looks wrong.',
};

// For grown-ups: pick who's reading, or add a child.
@Component({
  selector: 'app-family',
  standalone: true,
  imports: [FormsModule, RouterLink, AvatarComponent, AuthFrameComponent],
  template: `
    <app-auth-frame>
      <h1 class="font-display text-xl text-ink">Who's reading?</h1>
      <ul class="mt-4 space-y-3">
        @for (child of account.info()?.children; track child.id) {
          <li class="flex items-center gap-3 rounded-xl border border-cloud p-3">
            <app-avatar [animal]="child.avatar" [colour]="child.avatarColour" [extra]="child.avatarExtra" [name]="child.name" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-ink">{{ child.name }}</p>
              <p class="text-xs text-muted">Class {{ child.className }}{{ child.section }} · {{ child.school }}</p>
              <p class="text-xs text-moss-dark">{{ notes[child.status] }}</p>
            </div>
            @if (child.status === 'approved') {
              <button type="button" class="rounded-xl bg-moss px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark" [attr.aria-label]="'Start as ' + child.name" (click)="start(child)">Start</button>
            }
          </li>
        } @empty {
          <li class="text-sm text-muted">Add your child below to get started.</li>
        }
      </ul>

      @if (message()) {
        <p class="mt-4 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ message() }}</p>
      }

      @if (adding()) {
        <form class="mt-5 space-y-3 border-t border-cloud pt-5" (ngSubmit)="add()">
          <h2 class="font-display text-base text-ink">Add a child</h2>
          <label class="block text-sm text-ink">
            First name only
            <input [class]="box" name="name" maxlength="30" autocomplete="off" [(ngModel)]="name" />
          </label>
          <label class="block text-sm text-ink">
            School
            <select [class]="box" name="school" [(ngModel)]="school">
              <option value="" disabled>Pick a school</option>
              @for (s of schools(); track s) {
                <option [value]="s">{{ s }}</option>
              }
            </select>
            <span class="mt-1 block text-xs text-muted">Not on the list? Bookaroo isn't at that school yet.</span>
          </label>
          <div class="grid grid-cols-2 gap-3">
            <label class="block text-sm text-ink">
              Class
              <input [class]="box" name="className" maxlength="10" autocomplete="off" [(ngModel)]="className" />
            </label>
            <label class="block text-sm text-ink">
              Section
              <input [class]="box" name="section" maxlength="10" autocomplete="off" [(ngModel)]="section" />
            </label>
          </div>
          <label class="flex gap-3 rounded-xl bg-paper p-3 text-sm text-ink">
            <input type="checkbox" class="mt-0.5 h-5 w-5 shrink-0 accent-moss" name="consent" [(ngModel)]="consent" />
            <span>
              I'm this child's parent or guardian, and I give permission for Bookaroo to keep their first name, school,
              class and section, and the books they list, wish for and swap. Other children at their school can see their first
              name, class, section, avatar, the books they offer and how many swaps they've finished.
              Bookaroo also keeps my name and email, which other families can't see.
            </span>
          </label>
          <div class="flex gap-2">
            <button type="submit" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark disabled:opacity-50" [disabled]="saving()">Add child</button>
            <button type="button" class="rounded-xl border border-cloud px-5 py-2.5 text-sm text-ink" (click)="adding.set(false)">Cancel</button>
          </div>
        </form>
      } @else {
        <button type="button" class="mt-4 rounded-xl border border-moss bg-white px-5 py-2.5 text-sm font-medium text-moss transition hover:bg-moss-tint" (click)="open()">➕ Add a child</button>
      }

      <div class="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-cloud pt-4 text-sm">
        <span class="min-w-0 truncate text-muted">{{ account.info()?.parent?.email }}</span>
        <span class="flex gap-4">
          @if (account.info()?.parent?.isAdmin) {
            <a routerLink="/admin" class="text-moss hover:underline">Approvals</a>
          }
          <button type="button" class="text-moss hover:underline" (click)="signOut()">Sign out</button>
        </span>
      </div>
    </app-auth-frame>
  `,
})
export default class FamilyComponent {
  readonly account = inject(AccountService);
  private readonly router = inject(Router);

  readonly notes = STATUS_NOTES;
  readonly box = 'mt-1 w-full rounded-xl border border-cloud bg-paper px-3 py-2.5 focus:border-moss focus:outline-none';

  readonly schools = signal<string[]>([]);
  readonly adding = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');

  readonly name = signal('');
  readonly school = signal('');
  readonly className = signal('');
  readonly section = signal('');
  readonly consent = signal(false);

  async open(): Promise<void> {
    this.message.set('');
    this.schools.set(await this.account.schools());
    this.adding.set(true);
  }

  async add(): Promise<void> {
    if (this.saving()) return;
    if (![this.name(), this.school(), this.className(), this.section()].every((v) => v.trim())) {
      this.message.set('Please fill in every box.');
      return;
    }
    this.saving.set(true);
    const name = this.name().trim();
    const result = await this.account.addChild({
      name, school: this.school(), className: this.className(), section: this.section(), consent: this.consent(),
    });
    this.saving.set(false);
    if (!result.ok) {
      this.message.set(result.message);
      return;
    }
    this.message.set(`${name} is added! We'll check and let them in soon.`);
    this.adding.set(false);
    for (const field of [this.name, this.school, this.className, this.section]) field.set('');
    this.consent.set(false);
  }

  async start(child: Student): Promise<void> {
    const result = await this.account.pickChild(child.id);
    if (result.ok) this.router.navigateByUrl('/');
    else this.message.set(result.message);
  }

  async signOut(): Promise<void> {
    const result = await this.account.signOut();
    if (result.ok) this.router.navigateByUrl('/sign-in');
    else this.message.set(result.message);
  }
}

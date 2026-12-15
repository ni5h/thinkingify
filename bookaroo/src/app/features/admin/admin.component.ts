import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { WriteResult } from '../../core/data/http/api-client.service';
import { AdminInfo, ChildToApprove } from '../../core/models/account.model';
import { AccountService } from '../../core/session/account.service';

// For the grown-up in charge: choose the schools and approve each child.
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="mx-auto w-full max-w-3xl animate-slideUp px-4 py-10">
      <a routerLink="/family" class="text-sm text-moss hover:underline">← Back to my family</a>
      <h1 class="mt-2 font-display text-3xl text-ink">Approvals</h1>
      @if (message()) {
        <p class="mt-3 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark" role="status">{{ message() }}</p>
      }

      @for (group of groups(); track group.heading) {
        <section class="mt-8" [attr.aria-label]="group.heading">
          <h2 class="font-display text-xl text-ink">{{ group.heading }} ({{ group.children.length }})</h2>
          <ul class="mt-3 space-y-3">
            @for (row of group.children; track row.child.id) {
              <li class="flex flex-wrap items-center gap-3 rounded-2xl border border-cloud bg-white p-4 shadow-sm">
                <div class="min-w-0 flex-1 basis-60">
                  <p class="font-semibold text-ink">{{ row.child.name }}</p>
                  <p class="text-sm text-muted">Class {{ row.child.className }}{{ row.child.section }} · {{ row.child.school }}</p>
                  <p class="break-words text-sm text-muted">Parent: {{ row.parentName }} ({{ row.parentEmail }})</p>
                </div>
                @if (row.child.status !== 'approved') {
                  <button type="button" class="rounded-xl bg-moss px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark" [attr.aria-label]="'Approve ' + row.child.name" (click)="decide(row, 'approved')">Approve</button>
                }
                @if (row.child.status !== 'declined') {
                  <button type="button" class="rounded-xl border border-cloud px-4 py-2 text-sm text-ink" [attr.aria-label]="(row.child.status === 'approved' ? 'Remove access for ' : 'Decline ') + row.child.name" (click)="decide(row, 'declined')">{{ row.child.status === 'approved' ? 'Remove access' : 'Decline' }}</button>
                }
              </li>
            } @empty {
              <li class="text-sm text-muted">Nobody here.</li>
            }
          </ul>
        </section>
      }

      <section class="mt-10" aria-label="Schools">
        <h2 class="font-display text-xl text-ink">Schools</h2>
        <p class="mt-1 text-sm text-muted">Children can only see and swap with others at the same school.</p>
        <ul class="mt-3 flex flex-wrap gap-2">
          @for (school of info()?.schools; track school) {
            <li class="rounded-full bg-moss-tint px-4 py-1.5 text-sm text-moss-dark">{{ school }}</li>
          } @empty {
            <li class="text-sm text-muted">Add a school so families can join.</li>
          }
        </ul>
        <form class="mt-4 flex flex-wrap gap-2" (ngSubmit)="addSchool()">
          <input class="min-w-0 flex-1 basis-56 rounded-xl border border-cloud bg-white px-3 py-2.5 focus:border-moss focus:outline-none" name="school" maxlength="120" placeholder="School name" aria-label="School name" [(ngModel)]="newSchool" />
          <button type="submit" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark">Add school</button>
        </form>
      </section>
    </main>
  `,
})
export default class AdminComponent {
  private readonly account = inject(AccountService);

  readonly info = signal<AdminInfo | null>(null);
  readonly newSchool = signal('');
  readonly message = signal('');

  readonly groups = computed(() => {
    const all = this.info()?.children ?? [];
    return [
      { heading: 'Waiting', children: all.filter((r) => r.child.status === 'waiting') },
      { heading: 'Approved', children: all.filter((r) => r.child.status === 'approved') },
      { heading: 'Not approved', children: all.filter((r) => r.child.status === 'declined') },
    ];
  });

  constructor() {
    this.account.adminInfo().then((info) => this.info.set(info));
  }

  async decide(row: ChildToApprove, status: 'approved' | 'declined'): Promise<void> {
    const done = status === 'approved' ? `${row.child.name} can now use Bookaroo.` : `${row.child.name} can't use Bookaroo.`;
    this.show(await this.account.setChildStatus(row.child.id, status), done);
  }

  async addSchool(): Promise<void> {
    const name = this.newSchool().trim();
    if (!name) return;
    const result = await this.account.addSchool(name);
    this.show(result, `${name} is on the list.`);
    if (result.ok) this.newSchool.set('');
  }

  private show(result: WriteResult<AdminInfo>, done: string): void {
    if (result.ok) this.info.set(result.data);
    this.message.set(result.ok ? done : result.message);
  }
}

import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ExchangesRepository } from '../../core/data/exchanges.repository';
import { StatsService } from '../../core/data/stats.service';
import { StudentsRepository } from '../../core/data/students.repository';
import { BADGES, Stats } from '../../core/domain/achievements';
import { ANIMALS, COLOURS, EXTRAS } from '../../core/domain/avatar-pieces';
import { SessionService } from '../../core/session/session.service';
import { AvatarComponent } from '../../shared/avatar.component';

// 🙂 Your own page: your avatar, your numbers and your badges.
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [AvatarComponent],
  template: `
    @if (session.current(); as me) {
      <section class="flex flex-wrap items-center gap-5 pt-8">
        <app-avatar [animal]="me.avatar" [colour]="me.avatarColour" [extra]="me.avatarExtra" [name]="me.name" [large]="true" />
        <div>
          <h1 class="font-display text-3xl text-ink">{{ me.name }}</h1>
          <p class="text-muted">Class {{ me.className }}{{ me.section }}</p>
          @if (!building()) {
            <button type="button" class="mt-2 rounded-xl border border-moss px-4 py-2 text-sm font-medium text-moss transition hover:bg-moss-tint" (click)="startBuilding()">🧩 Build my avatar</button>
          }
        </div>
      </section>

      @if (message()) {
        <p class="mt-4 rounded-xl bg-moss-tint px-4 py-3 text-sm text-moss-dark" role="status">{{ message() }}</p>
      }

      @if (building()) {
        <section class="mt-6 rounded-2xl border border-cloud bg-white p-5 shadow-sm" aria-label="Avatar Builder">
          <div class="flex flex-wrap items-center gap-4">
            <app-avatar [animal]="animal()" [colour]="colour()" [extra]="extra()" [large]="true" />
            <h2 class="font-display text-xl text-ink">Avatar Builder</h2>
          </div>

          <h3 class="mt-5 text-sm font-semibold text-ink">1. Pick an animal</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (a of animals; track a) {
              <button type="button" class="h-11 w-11 rounded-xl border-2 text-2xl transition" [class]="animal() === a ? 'border-moss bg-moss-tint' : 'border-cloud hover:border-moss'" [attr.aria-pressed]="animal() === a" [attr.aria-label]="'Animal ' + a" (click)="animal.set(a)">{{ a }}</button>
            }
          </div>

          <h3 class="mt-5 text-sm font-semibold text-ink">2. Pick a colour</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (c of colours; track c.value) {
              <button type="button" class="h-11 w-11 rounded-full border-2 transition" [class]="colour() === c.value ? 'border-moss ring-2 ring-moss/30' : 'border-cloud hover:border-moss'" [style.background-color]="c.value" [attr.aria-pressed]="colour() === c.value" [attr.aria-label]="c.name" [title]="c.name" (click)="colour.set(c.value)"></button>
            }
          </div>

          <h3 class="mt-5 text-sm font-semibold text-ink">3. Pick a cool extra</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (x of extras; track x.name) {
              <button type="button" class="h-11 min-w-11 rounded-xl border-2 px-2 text-xl transition" [class]="extra() === x.value ? 'border-moss bg-moss-tint' : 'border-cloud hover:border-moss'" [attr.aria-pressed]="extra() === x.value" [attr.aria-label]="x.name" [title]="x.name" (click)="extra.set(x.value)">{{ x.value || 'None' }}</button>
            }
          </div>

          <div class="mt-6 flex flex-wrap gap-2">
            <button type="button" class="rounded-xl bg-moss px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark" (click)="save()">Save my avatar</button>
            <button type="button" class="rounded-xl border border-cloud px-5 py-2.5 text-sm text-ink" (click)="building.set(false)">Cancel</button>
          </div>
        </section>
      }

      <section class="mt-8" aria-label="My numbers">
        <h2 class="font-display text-xl text-ink">My numbers</h2>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          @for (tile of tiles(); track tile.label) {
            <div class="rounded-2xl border border-cloud bg-white p-4">
              <p class="font-display text-2xl" [class]="tile.soon ? 'text-muted' : 'text-moss'">{{ tile.soon ? '–' : tile.value }}</p>
              <p class="text-sm text-ink">{{ tile.label }}</p>
              @if (tile.soon) {
                <p class="text-xs text-muted">Coming soon</p>
              }
            </div>
          }
        </div>
      </section>

      <section class="mt-8" aria-label="My badges">
        <h2 class="font-display text-xl text-ink">Reading Achievements</h2>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          @for (badge of badges(); track badge.name) {
            <div class="rounded-2xl border p-4 text-center" [class]="badge.got ? 'border-amber bg-amber/20' : 'border-cloud bg-white opacity-60'">
              <div class="text-3xl" [class.grayscale]="!badge.got" aria-hidden="true">{{ badge.emoji }}</div>
              <p class="mt-1 text-sm font-semibold text-ink">{{ badge.name }}</p>
              <p class="text-xs text-muted">{{ badge.got ? 'Earned!' : badge.how }}</p>
            </div>
          }
        </div>
      </section>
    }
  `,
})
export default class ProfileComponent {
  readonly session = inject(SessionService);
  private readonly students = inject(StudentsRepository);
  private readonly statsService = inject(StatsService);
  private readonly exchanges = inject(ExchangesRepository);

  readonly animals = ANIMALS;
  readonly colours = COLOURS;
  readonly extras = EXTRAS;

  readonly building = signal(false);
  readonly animal = signal('');
  readonly colour = signal('');
  readonly extra = signal('');
  readonly message = signal('');
  readonly stats = signal<Stats>({ listed: 0, received: 0, swaps: 0, wishes: 0 });

  readonly tiles = computed(() => [
    { label: 'Books listed', value: this.stats().listed, soon: false },
    { label: 'Books received', value: this.stats().received, soon: false },
    { label: 'Swaps completed', value: this.stats().swaps, soon: false },
    { label: 'Reviews written', value: 0, soon: true },
    { label: 'Stories published', value: 0, soon: true },
    { label: 'Stories written together', value: 0, soon: true },
  ]);

  readonly badges = computed(() => BADGES.map((b) => ({ ...b, got: b.earned(this.stats()) })));

  constructor() {
    effect(() => {
      this.exchanges.changes();
      const me = this.session.current();
      if (me) untracked(() => this.statsService.load(me.id).then((s) => this.stats.set(s)));
    });
  }

  startBuilding(): void {
    const me = this.session.current();
    if (!me) return;
    this.animal.set(me.avatar);
    this.colour.set(me.avatarColour ?? COLOURS[0].value);
    this.extra.set(me.avatarExtra ?? '');
    this.message.set('');
    this.building.set(true);
  }

  async save(): Promise<void> {
    const me = this.session.current();
    if (!me) return;
    const updated = await this.students.updateAvatar(me.id, { avatar: this.animal(), avatarColour: this.colour(), avatarExtra: this.extra() });
    if (updated) {
      this.session.refresh(updated);
      this.building.set(false);
      this.message.set('Looking great! Your new avatar is saved. 🎉');
    }
  }
}

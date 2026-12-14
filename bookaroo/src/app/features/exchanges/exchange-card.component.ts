import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { ExchangesRepository } from '../../core/data/exchanges.repository';
import { allowedActions, ExchangeAction, STATUS_WORDS } from '../../core/domain/exchange-rules';
import { ExchangeView } from '../../core/models/exchange.model';
import { SessionService } from '../../core/session/session.service';
import { BookCoverComponent } from '../../shared/book-cover.component';

// The words on each button, and the question we ask before doing it.
const ACTION_WORDS: Record<ExchangeAction, { label: string; question: string }> = {
  accept: { label: 'Yes, swap!', question: 'Say yes? Both books will be saved for this swap.' },
  decline: { label: 'No, thanks', question: 'Say no to this swap?' },
  withdraw: { label: 'Take Back', question: 'Take back your request?' },
  confirm: { label: 'I Received My Book', question: 'Do you really have your new book in your hands?' },
  'ask-cancel': { label: 'Ask to Cancel', question: 'Ask the other student to cancel this swap?' },
  'agree-cancel': { label: 'Yes, cancel it', question: 'Cancel this swap? Nobody will swap any books.' },
  'keep-going': { label: 'Keep the swap', question: 'Keep this swap going?' },
  report: { label: 'Report a Problem', question: 'Tell a teacher there is a problem with this swap?' },
};

// One swap: the two books, who it's with, where it's up to, and the buttons.
@Component({
  selector: 'app-exchange-card',
  standalone: true,
  imports: [DatePipe, BookCoverComponent],
  template: `
    <article class="rounded-2xl border border-cloud bg-white p-4 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="font-semibold text-ink"><span aria-hidden="true">{{ other().avatar }}</span> Swap with {{ other().name }}</p>
        <span class="rounded-full bg-moss-tint px-3 py-1 text-xs text-moss-dark">{{ statusWords() }}</span>
      </div>

      <div class="mt-3 flex items-center gap-3">
        <div class="w-20 shrink-0">
          <p class="mb-1 text-xs text-muted">{{ isDone() ? 'You gave' : 'You give' }}</p>
          <app-book-cover [title]="youGive().title" [small]="true" />
        </div>
        <span class="text-xl" aria-hidden="true">🔁</span>
        <div class="w-20 shrink-0">
          <p class="mb-1 text-xs text-muted">{{ isDone() ? 'You got' : 'You get' }}</p>
          <app-book-cover [title]="youGet().title" [small]="true" />
        </div>
        <div class="min-w-0 flex-1 text-sm text-ink">
          <p class="truncate">{{ youGive().title }}</p>
          <p class="truncate">for {{ youGet().title }}</p>
          <p class="mt-1 text-xs text-muted">Asked on {{ view().exchange.createdAt | date: 'd MMM yyyy' }}</p>
          @if (view().exchange.completedAt) {
            <p class="text-xs text-muted">Finished on {{ view().exchange.completedAt | date: 'd MMM yyyy' }}</p>
          }
        </div>
      </div>

      @if (showConfirmations()) {
        <p class="mt-3 text-sm text-ink">
          You: {{ iConfirmed() ? '✅ got it' : '⏳ waiting' }} · {{ other().name }}: {{ theyConfirmed() ? '✅ got it' : '⏳ waiting' }}
        </p>
        <p class="mt-1 text-xs text-muted">Meet at a place your school has said is OK. Bookaroo doesn't deliver books.</p>
      }

      @if (cancelNote()) {
        <p class="mt-3 rounded-xl bg-paper px-3 py-2 text-sm text-ink">{{ cancelNote() }}</p>
      }
      @if (view().exchange.closedNote) {
        <p class="mt-3 rounded-xl bg-paper px-3 py-2 text-sm text-ink">{{ view().exchange.closedNote }}</p>
      }
      @if (problem()) {
        <p class="mt-3 rounded-xl bg-moss-tint px-3 py-2 text-sm text-moss-dark" role="status">{{ problem() }}</p>
      }

      @if (asking(); as action) {
        <div class="mt-3 rounded-xl bg-moss-tint p-3">
          <p class="text-sm font-medium text-ink">{{ words[action].question }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button type="button" class="rounded-xl bg-moss px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-moss-dark" (click)="doIt(action)">Yes, I'm sure</button>
            <button type="button" class="rounded-xl border border-cloud bg-white px-4 py-2 text-sm text-ink" (click)="asking.set(null)">Go back</button>
          </div>
        </div>
      } @else if (actions().length) {
        <div class="mt-3 flex flex-wrap gap-2">
          @for (action of actions(); track action; let first = $first) {
            <button
              type="button"
              class="rounded-xl px-4 py-2 text-sm font-medium transition"
              [class]="first ? 'bg-moss text-white hover:bg-moss-dark' : 'border border-cloud text-ink hover:border-moss'"
              (click)="asking.set(action)">
              {{ words[action].label }}
            </button>
          }
        </div>
      }
    </article>
  `,
})
export class ExchangeCardComponent {
  private readonly session = inject(SessionService);
  private readonly exchanges = inject(ExchangesRepository);

  readonly view = input.required<ExchangeView>();
  readonly words = ACTION_WORDS;

  readonly asking = signal<ExchangeAction | null>(null);
  readonly problem = signal('');

  private readonly myId = computed(() => this.session.current()?.id ?? '');
  private readonly iAmRequester = computed(() => this.view().exchange.requesterId === this.myId());

  readonly other = computed(() => (this.iAmRequester() ? this.view().owner : this.view().requester));
  readonly youGive = computed(() => (this.iAmRequester() ? this.view().offeredBook : this.view().requestedBook));
  readonly youGet = computed(() => (this.iAmRequester() ? this.view().requestedBook : this.view().offeredBook));

  readonly statusWords = computed(() => STATUS_WORDS[this.view().exchange.status]);
  readonly actions = computed(() => allowedActions(this.view().exchange, this.myId()));
  readonly isDone = computed(() => this.view().exchange.status === 'completed');
  readonly showConfirmations = computed(() => ['handover_pending', 'awaiting_confirmation'].includes(this.view().exchange.status));
  readonly iConfirmed = computed(() => this.view().exchange.confirmedBy.includes(this.myId()));
  readonly theyConfirmed = computed(() => this.view().exchange.confirmedBy.includes(this.other().id));

  readonly cancelNote = computed(() => {
    const askedBy = this.view().exchange.cancelRequestedBy;
    if (!askedBy) return '';
    return askedBy === this.myId() ? `You asked to cancel. Waiting for ${this.other().name} to agree.` : `${this.other().name} asked to cancel this swap.`;
  });

  async doIt(action: ExchangeAction): Promise<void> {
    this.asking.set(null);
    const result = await this.exchanges.act(this.view().exchange.id, this.myId(), action);
    this.problem.set(result.ok ? '' : result.message);
  }
}

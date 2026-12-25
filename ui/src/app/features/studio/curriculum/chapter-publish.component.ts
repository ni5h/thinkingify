import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurriculumService } from '../../../core/services/curriculum.service';
import { Asset, ChapterContent, ConceptReview, CurriculumStatus, Item, STATUS_LABELS, StatusCounts } from '../../../core/models/curriculum';

const APPROVE = 'min-h-11 rounded-xl bg-moss px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-moss-dark transition-colors disabled:opacity-50';
const GHOST = 'min-h-11 inline-flex items-center rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-cloud/60 hover:text-ink transition-colors disabled:opacity-50';

@Component({
  selector: 'app-chapter-publish',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a routerLink="/studio/curriculum" class="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-cloud/60 hover:text-ink transition-colors">&larr; Curriculum</a>
    <h1 class="font-display text-3xl mt-4">Review &amp; publish</h1>
    <p class="text-muted mt-1">{{ chapterTitle() }}</p>

    @if (loading()) {
      <p class="text-muted mt-6">Loading…</p>
    } @else if (content(); as c) {
      <!-- Totals -->
      <div class="grid grid-cols-3 gap-3 mt-6">
        <div class="rounded-2xl border border-cloud bg-white shadow-sm p-4">
          <p class="text-xs text-muted font-mono">To review</p>
          <p class="font-display text-3xl text-ink mt-1">{{ c.draft_count }}</p>
        </div>
        <div class="rounded-2xl border border-cloud bg-white shadow-sm p-4">
          <p class="text-xs text-muted font-mono">Approved</p>
          <p class="font-display text-3xl text-ink mt-1">{{ c.publishable_count }}</p>
        </div>
        <div class="rounded-2xl border border-cloud bg-white shadow-sm p-4">
          <p class="text-xs text-muted font-mono">Live</p>
          <p class="font-display text-3xl text-ink mt-1">{{ c.live_count }}</p>
        </div>
      </div>

      <!-- Actions -->
      <div class="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" class="${APPROVE}" [disabled]="busy() || c.publishable_count === 0" (click)="publish()">
          Publish {{ c.publishable_count }} approved
        </button>
        @if (c.live_count > 0) {
          <button type="button" class="${GHOST}" [disabled]="busy()" (click)="retire()">Unpublish live content</button>
        }
        @if (message()) { <span role="status" class="text-sm text-moss-dark">{{ message() }}</span> }
        @if (error()) { <span role="alert" class="text-sm text-ink">{{ error() }}</span> }
      </div>
      <p class="text-xs text-muted mt-3">Only approved cards and questions go live. Unpublishing hides live content from learners; nothing is deleted.</p>

      <!-- Per-concept review -->
      <h2 class="font-display text-lg mt-8">By concept</h2>
      <div class="mt-3 flex flex-col gap-2">
        @for (con of c.concepts; track con.concept_id) {
          <details class="rounded-xl border border-cloud bg-white shadow-sm px-4 py-3">
            <summary class="cursor-pointer text-sm text-ink">
              {{ con.title }}
              <span class="block mt-1 text-xs font-mono text-muted">
                {{ total(con.assets) }} cards{{ con.assets.draft ? ' · ' + con.assets.draft + ' to review' : '' }},
                {{ total(con.items) }} questions{{ con.items.draft ? ' · ' + con.items.draft + ' to review' : '' }}
              </span>
            </summary>

            @if (reviewOf(con.concept_id); as r) {
              <div class="mt-4 flex flex-col gap-3">
                @for (asset of r.assets; track asset.id) {
                  <article class="rounded-xl border border-cloud p-4 text-sm text-ink">
                    <p class="text-xs font-mono text-muted">{{ asset.kind }} &middot; {{ statusLabels[asset.status] }}</p>
                    @if (asset.data; as d) {
                      @if (d.title) { <h3 class="font-display text-lg mt-1">{{ d.title }}</h3> }
                      @if (picture(asset); as src) {
                        <img [src]="src" [alt]="d.visual_brief ?? ''" class="w-full max-w-[220px] mt-2" />
                      }
                      @if (d.text) { <p class="mt-2 text-base">{{ d.text }}</p> }
                      @if (d.audio_script) { <p class="mt-2"><strong>Read aloud:</strong> {{ d.audio_script }}</p> }
                      @if (d.think; as t) {
                        <p class="mt-2"><strong>Think first:</strong> {{ t.q }}</p>
                        <ul class="mt-1 list-disc pl-5">
                          @for (o of t.options ?? []; track $index) {
                            <li>{{ o }}@if ($index === t.answer_index) { <strong> (answer)</strong> }</li>
                          }
                        </ul>
                        @if (t.why) { <p class="mt-1"><strong>Why:</strong> {{ t.why }}</p> }
                      }
                      @if (d.lines?.length) {
                        <ul class="mt-2 list-disc pl-5">
                          @for (line of d.lines; track $index) { <li>{{ line }}</li> }
                        </ul>
                      }
                      @if (d.remember) { <p class="mt-2"><strong>Remember:</strong> {{ d.remember }}</p> }
                    }
                    @if (asset.body) { <p class="mt-2">{{ asset.body }}</p> }
                    <div class="mt-3 flex flex-wrap gap-2">
                      @if (asset.status === 'draft') {
                        <button type="button" class="${APPROVE}" [disabled]="busy()" (click)="decide(asset, 'asset')">Approve</button>
                      } @else {
                        <button type="button" class="${GHOST}" [disabled]="busy()" (click)="decide(asset, 'asset')">Undo approval</button>
                      }
                    </div>
                  </article>
                }
                @for (item of r.items; track item.id) {
                  <article class="rounded-xl border border-cloud p-4 text-sm text-ink">
                    <p class="text-xs font-mono text-muted">question &middot; level {{ item.difficulty }} &middot; {{ statusLabels[item.status] }}</p>
                    <p class="mt-2 text-base">{{ item.body || '(no text)' }}</p>
                    @if (item.options?.length) {
                      <ul class="mt-1 list-disc pl-5">
                        @for (o of item.options; track $index) {
                          <li>{{ o }}@if (o === item.answer_key) { <strong> (answer)</strong> }</li>
                        }
                      </ul>
                    }
                    @if (!item.options?.includes(item.answer_key ?? '')) {
                      <p class="mt-1"><strong>Answer:</strong> {{ item.answer_key || '(none set)' }}</p>
                    }
                    @if (item.hint) { <p class="mt-1"><strong>Hint:</strong> {{ item.hint }}</p> }
                    <div class="mt-3 flex flex-wrap gap-2">
                      @if (item.status === 'draft') {
                        <button type="button" class="${APPROVE}" [disabled]="busy()" (click)="decide(item, 'item')">Approve</button>
                      } @else {
                        <button type="button" class="${GHOST}" [disabled]="busy()" (click)="decide(item, 'item')">Undo approval</button>
                      }
                      <a [routerLink]="['/studio/curriculum/items', item.id, 'edit']" class="${GHOST}">Edit</a>
                    </div>
                  </article>
                }
                @if (!r.assets.length && !r.items.length) {
                  <p class="text-muted text-sm">Nothing waiting for review here.</p>
                }
              </div>
            }
          </details>
        } @empty {
          <p class="text-muted text-sm">No concepts in this chapter yet.</p>
        }
      </div>
    } @else {
      <p class="text-muted mt-6">Couldn't load this chapter.</p>
    }
  `,
})
export default class ChapterPublishComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly curriculum = inject(CurriculumService);

  private readonly chapterId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly statusLabels = STATUS_LABELS;
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly content = signal<ChapterContent | null>(null);
  readonly message = signal('');
  readonly error = signal('');
  private readonly review = signal<ConceptReview[]>([]);
  private readonly reviewById = computed(() => new Map(this.review().map((r) => [r.concept_id, r])));

  readonly chapterTitle = computed(
    () => (this.curriculum.chapters() ?? []).find((c) => c.id === this.chapterId)?.title ?? 'This chapter',
  );

  async ngOnInit(): Promise<void> {
    try {
      await this.reload();
    } catch {
      this.content.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  // Refreshes in place, so the concept being reviewed stays open.
  private async reload(): Promise<void> {
    const [content, review] = await Promise.all([
      this.curriculum.getChapterContent(this.chapterId),
      this.curriculum.getChapterReview(this.chapterId),
    ]);
    this.content.set(content);
    this.review.set(review);
  }

  private async run(action: () => Promise<string>): Promise<void> {
    this.busy.set(true);
    this.message.set('');
    this.error.set('');
    try {
      const message = await action();
      await this.reload();
      this.message.set(message);
    } catch {
      this.error.set('That did not work. Refresh the page and try again.');
    } finally {
      this.busy.set(false);
    }
  }

  decide(row: { id: string; status: CurriculumStatus }, type: 'asset' | 'item'): Promise<void> {
    const action = row.status === 'draft' ? 'submit-for-review' : 'back-to-draft';
    return this.run(async () => {
      if (type === 'asset') await this.curriculum.transitionAsset(row.id, action);
      else await this.curriculum.transitionItem(row.id, action);
      return '';
    });
  }

  publish(): Promise<void> {
    return this.run(async () => {
      const r = await this.curriculum.publishChapter(this.chapterId);
      return `Published ${r.assets} cards and ${r.items} questions.`;
    });
  }

  retire(): Promise<void> {
    return this.run(async () => {
      const r = await this.curriculum.retireChapter(this.chapterId);
      return `Unpublished ${r.assets} cards and ${r.items} questions.`;
    });
  }

  reviewOf(conceptId: string): { assets: Asset[]; items: Item[] } | undefined {
    return this.reviewById().get(conceptId);
  }

  // Shown as an image, never as page markup, so an unreviewed drawing can't run anything.
  picture(asset: Asset): string | null {
    const svg = asset.data?.visual_svg;
    if (!svg) return asset.url;
    const drawable = /\sxmlns\s*=/.test(svg) ? svg : svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(drawable);
  }

  total(c: StatusCounts): number {
    return c.draft + c.reviewed + c.live + c.retired;
  }
}

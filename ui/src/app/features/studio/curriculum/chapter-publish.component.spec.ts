import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import ChapterPublishComponent from './chapter-publish.component';
import { CurriculumService } from '../../../core/services/curriculum.service';

function counts(partial: Partial<Record<string, number>>) {
  return { draft: 0, reviewed: 0, live: 0, retired: 0, ...partial };
}

const content = {
  concepts: [
    { concept_id: 'x', title: 'Animal Groups', order_index: 0, items: counts({ draft: 2 }), assets: counts({ draft: 3, live: 1 }) },
  ],
  item_totals: counts({ draft: 2 }),
  asset_totals: counts({ draft: 3, live: 1 }),
  publishable_count: 0,
  draft_count: 5,
  live_count: 1,
};

const card = {
  id: 'a1', concept_id: 'x', kind: 'card', body: null, url: null, status: 'draft',
  data: {
    title: 'Warm blood', text: 'Mammals keep warm.', audio_script: 'Think of a cat.', visual_svg: '<svg viewBox="0 0 1 1"></svg>',
    think: { q: 'Is a cat a mammal?', options: ['Yes', 'No'], answer_index: 0, why: 'It feeds milk.' },
  },
};
const item = { id: 'i1', concept_id: 'x', kind: 'apply', difficulty: 2, body: 'Which is a bird?', options: ['Crow', 'Cow'], answer_key: 'Crow', hint: 'Feathers', status: 'draft' };
const review = [{ concept_id: 'x', title: 'Animal Groups', assets: [card], items: [item] }];

function mount(service: unknown) {
  TestBed.configureTestingModule({
    imports: [ChapterPublishComponent],
    providers: [
      provideRouter([]),
      { provide: CurriculumService, useValue: service },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', 'ch1']]) } } },
    ],
  });
  return TestBed.createComponent(ChapterPublishComponent);
}

describe('ChapterPublishComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  const base = {
    chapters: () => [{ id: 'ch1', title: 'Animals' }],
    getChapterContent: async () => content,
    getChapterReview: async () => review,
  };

  async function show(service: unknown) {
    const fixture = mount(service);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }
  const buttons = (el: HTMLElement, label: string) =>
    Array.from(el.querySelectorAll('button')).filter((b) => b.textContent?.includes(label));

  it('shows drafts in full and does not offer to publish them', async () => {
    const el = (await show(base)).nativeElement as HTMLElement;
    const text = el.textContent as string;
    for (const part of ['Animals', 'Animal Groups', 'Mammals keep warm.', 'Think of a cat.', 'It feeds milk.', 'Which is a bird?', 'Feathers', 'Unpublish']) {
      expect(text).toContain(part);
    }
    expect(el.querySelector('img')?.src).toContain('data:image/svg+xml');
    expect(buttons(el, 'Publish 0 approved')[0].disabled).toBeTrue();
  });

  it('approves cards and questions one at a time', async () => {
    const calls: string[][] = [];
    const fixture = await show({
      ...base,
      transitionAsset: async (id: string, action: string) => { calls.push(['asset', id, action]); },
      transitionItem: async (id: string, action: string) => { calls.push(['item', id, action]); },
    });
    for (const i of [0, 1]) {
      buttons(fixture.nativeElement, 'Approve')[i].click();
      await fixture.whenStable();
      fixture.detectChanges();
    }
    expect(calls).toEqual([['asset', 'a1', 'submit-for-review'], ['item', 'i1', 'submit-for-review']]);
  });

  it('publishes approved content and reports what went live', async () => {
    const fixture = await show({
      ...base,
      getChapterContent: async () => ({ ...content, draft_count: 0, publishable_count: 5 }),
      publishChapter: async () => ({ items: 2, assets: 3 }),
    });
    buttons(fixture.nativeElement, 'Publish 5 approved')[0].click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Published 3 cards and 2 questions.');
  });

  it('says so when an action fails', async () => {
    const fixture = await show({ ...base, transitionAsset: async () => { throw new Error('409'); } });
    buttons(fixture.nativeElement, 'Approve')[0].click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('did not work');
  });
});

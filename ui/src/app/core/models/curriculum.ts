export type CurriculumStatus = 'draft' | 'reviewed' | 'live' | 'retired';
export type AssetKind = 'audio' | 'script' | 'visual' | 'card' | 'recap';
export type ItemKind = 'recall' | 'apply' | 'explain' | 'spot_the_mistake' | 'puzzle';

export interface Subject {
  id: string;
  name: string;
  code: string;
  grade: number;
}

export interface Chapter {
  id: string;
  subject_id: string;
  title: string;
  order_index: number;
  book_refs: string[];
}

export interface Concept {
  id: string;
  chapter_id: string;
  title: string;
  order_index: number;
  prerequisites: string[];
}

export interface Skill {
  id: string;
  subject_id: string;
  name: string;
  level: number;
}

export interface Item {
  id: string;
  concept_id: string;
  skill_id: string | null;
  kind: ItemKind;
  difficulty: number;
  body: string;
  options?: string[] | null;
  answer_key: string | null;
  hint?: string | null;
  status: CurriculumStatus;
  updated_at: string;
}

// Write shapes (optional fields = PATCH-friendly).
export interface SubjectDraft {
  name: string;
  code: string;
  grade?: number;
}
export interface ChapterDraft {
  subject_id?: string;
  title?: string;
  order_index?: number;
  book_refs?: string[];
}
export interface ConceptDraft {
  chapter_id?: string;
  title?: string;
  order_index?: number;
  prerequisites?: string[];
}
export interface SkillDraft {
  subject_id?: string;
  name?: string;
  level?: number;
}
export interface ItemDraft {
  concept_id?: string;
  skill_id?: string | null;
  kind?: ItemKind;
  difficulty?: number;
  body?: string;
  answer_key?: string | null;
}

export const ITEM_KINDS: ItemKind[] = ['recall', 'apply', 'explain', 'spot_the_mistake', 'puzzle'];
export const CURRICULUM_STATUSES: CurriculumStatus[] = ['draft', 'reviewed', 'live', 'retired'];

export const ITEM_KIND_LABELS: Record<ItemKind, string> = {
  recall: 'Recall',
  apply: 'Apply',
  explain: 'Explain',
  spot_the_mistake: 'Spot the mistake',
  puzzle: 'Puzzle',
};

export const STATUS_LABELS: Record<CurriculumStatus, string> = {
  draft: 'Draft',
  reviewed: 'Approved',
  live: 'Live',
  retired: 'Retired',
};

export type StatusCounts = Record<CurriculumStatus, number>;

export interface ConceptContent {
  concept_id: string;
  title: string;
  order_index: number;
  items: StatusCounts;
  assets: StatusCounts;
}

export interface ChapterContent {
  concepts: ConceptContent[];
  item_totals: StatusCounts;
  asset_totals: StatusCounts;
  publishable_count: number; // approved, ready to go live
  draft_count: number; // still needs approval
  live_count: number;
}

// `data` on a card or recap asset; every field is model-written, so none is certain.
export interface AssetData {
  title?: string;
  text?: string;
  visual_brief?: string;
  visual_svg?: string | null;
  audio_script?: string;
  think?: { q?: string; options?: string[]; answer_index?: number; why?: string };
  lines?: string[];
  remember?: string;
}

export interface Asset {
  id: string;
  concept_id: string;
  kind: AssetKind;
  body: string | null;
  url: string | null;
  data: AssetData | null;
  status: CurriculumStatus;
}

export interface ConceptReview {
  concept_id: string;
  title: string;
  assets: Asset[];
  items: Item[];
}

export interface PublishResult {
  items: number;
  assets: number;
}

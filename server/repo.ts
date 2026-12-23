// One repository interface. localRepo.ts and mongoRepo.ts implement it.
import type {
  CaseEntry, Category, Entry, LibraryEntry, MemoryNode, PersonaEntry, QuestionEntry, SearchMode, Testimony,
} from '../shared/types.ts';
import { entrySchema } from './validate.ts';

export const DAY_MS = 86_400_000;
export const PENDING_TTL_MS = 7 * DAY_MS;
export const ELIGIBLE_AGE_MS = 12 * 3_600_000;
export const MAX_NODES = 500;

/** The entries are small and only change by seeding, so both modes keep them in memory. */
export class Catalog {
  byId = new Map<string, Entry>();
  library: LibraryEntry[] = [];
  questions: QuestionEntry[] = [];
  cases: CaseEntry[] = [];
  landing: string[] = [];
  problems: string[] = [];

  constructor(entries: readonly unknown[]) {
    for (const raw of entries) {
      const parsed = entrySchema.safeParse(raw);
      const label = (raw as { id?: string })?.id ?? '(no id)';
      if (!parsed.success) { this.problems.push(`${label}: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`); continue; }
      if (this.byId.has(label)) { this.problems.push(`${label}: duplicate id`); continue; }
      this.byId.set(parsed.data.id, parsed.data);
    }
    for (const e of this.byId.values()) {
      if (e.type === 'record' || e.type === 'rumour') this.library.push(e);
      else if (e.type === 'question') this.questions.push(e);
      else if (e.type === 'landingLine') this.landing.push(e.text);
      else if (e.type === 'case') {
        if (this.persona(e.personaId) && this.item(e.centralClaimId)) this.cases.push(e);
        else this.problems.push(`${e.id}: its persona or central claim is not on file`);
      }
    }
  }
  item(id: string): LibraryEntry | undefined {
    const e = this.byId.get(id);
    return e?.type === 'record' || e?.type === 'rumour' ? e : undefined;
  }
  persona(id: string): PersonaEntry | undefined {
    const e = this.byId.get(id);
    return e?.type === 'persona' ? e : undefined;
  }
  question(id: string): QuestionEntry | undefined {
    const e = this.byId.get(id);
    return e?.type === 'question' ? e : undefined;
  }
  caseOf(id: string): CaseEntry | undefined { return this.cases.find((c) => c.id === id); }
}

export interface Match<T> { entry: T; score: number }
export interface LibraryQuery { q: string; mode: SearchMode; type?: 'record' | 'rumour'; category?: Category }

export interface Repo {
  kind: 'mongodb' | 'local';
  catalog: Catalog;
  searchState(): Promise<'atlas' | 'local' | 'unavailable'>;
  /** Best match first, already above the match threshold. Throws when search is down. */
  searchQuestions(text: string): Promise<Match<QuestionEntry>[]>;
  searchLibrary(q: LibraryQuery): Promise<Match<LibraryEntry>[]>;
  /** Approved, and more than 12 hours old. */
  eligibleTestimonies(caseId: string): Promise<Testimony[]>;
  addTestimony(t: Testimony): Promise<void>;
  /** Idempotent on node id. */
  addNode(n: MemoryNode): Promise<void>;
  recentNodes(limit: number): Promise<{ nodes: MemoryNode[]; total: number }>;
  node(id: string): Promise<MemoryNode | null>;
  close(): Promise<void>;
}

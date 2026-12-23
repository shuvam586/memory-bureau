import { randomBytes } from 'node:crypto';
import type { AtlasNode, CaseEntry, LibraryEntry, MemoryNode, NodeDetail, RecordEntry, RevealItem, Topic } from '../shared/types.ts';
import type { Ai } from './ai.ts';
import { HttpError, roundExpired } from './errors.ts';
import type { Catalog, Repo } from './repo.ts';
import { pick } from './text.ts';

export interface Deps { repo: Repo; ai: Ai; now: () => number; rng: () => number; dealer: Dealer }

export const inEra = (e: LibraryEntry, year: number) => e.eraStart <= year && year <= e.eraEnd;
export const sharedTopics = (a: readonly Topic[], b: readonly Topic[]) => a.filter((t) => b.includes(t)).length;
/** Plain hex: a UUID's four-digit groups can look like years. */
export const newId = (prefix: string) => `${prefix}_${randomBytes(16).toString('hex')}`;
export const records = (c: Catalog) => c.library.filter((e): e is RecordEntry => e.type === 'record');

export function reveal(e: LibraryEntry): RevealItem {
  return {
    entryId: e.id, kind: e.type, text: e.text, fictionScore: e.type === 'rumour' ? e.fictionScore : 0,
    speculative: e.type === 'record' && !!e.speculative, sources: e.sources,
    ...(e.type === 'rumour' ? { actualVersion: e.actualVersion } : {}),
  };
}
export function atlasNode(n: MemoryNode, catalog: Catalog): AtlasNode | null {
  const c = catalog.caseOf(n.caseId);
  const claim = c && catalog.item(c.centralClaimId);
  return claim ? { ...n, category: claim.category, originYear: c.originYear } : null;
}
export function nodeDetail(n: MemoryNode, catalog: Catalog): NodeDetail | null {
  const node = atlasNode(n, catalog);
  if (!node) return null;
  const c = catalog.caseOf(n.caseId)!;
  const claim = catalog.item(c.centralClaimId)!;
  return {
    node, personaRole: catalog.persona(c.personaId)!.role, claimText: c.claimText,
    actually: claim.type === 'rumour' ? claim.actualVersion : claim.text, sources: claim.sources,
  };
}

/** Deals cases so that none comes back until about half the others have been seen. Remembers cases, not people. */
export class Dealer {
  private recent: string[] = [];
  private rng: () => number;
  constructor(rng: () => number) { this.rng = rng; }
  deal(cases: CaseEntry[]): CaseEntry {
    if (!cases.length) throw new HttpError(503, 'server', 'The Bureau has no suitable cases on file yet. Try again shortly.');
    const hold = new Set(this.recent.slice(-Math.floor(cases.length / 2)));
    const fresh = cases.filter((c) => !hold.has(c.id));
    const chosen = pick(fresh.length ? fresh : cases, this.rng);
    this.recent = [...this.recent.filter((id) => id !== chosen.id), chosen.id].slice(-200);
    return chosen;
  }
}

export const ROUND_TTL_MS = 30 * 60_000;
const MAX_ROUNDS = 5000;
/** Rounds live in memory for 30 minutes after they were last touched. */
export class RoundStore<R extends { id: string }> {
  private rounds = new Map<string, { round: R; touched: number }>();
  private now: () => number;
  constructor(now: () => number) { this.now = now; }
  add(round: R) {
    for (const [id, r] of this.rounds) { // oldest use first, so stop at the first live one
      if (this.now() - r.touched <= ROUND_TTL_MS) break;
      this.rounds.delete(id);
    }
    if (this.rounds.size >= MAX_ROUNDS) this.rounds.delete(this.rounds.keys().next().value!);
    this.rounds.set(round.id, { round, touched: this.now() });
    return round;
  }
  get(id: string): R {
    const held = this.rounds.get(id);
    this.rounds.delete(id); // re-inserting keeps the map ordered by last use
    if (!held || this.now() - held.touched > ROUND_TTL_MS) throw roundExpired();
    held.touched = this.now();
    this.rounds.set(id, held);
    return held.round;
  }
}

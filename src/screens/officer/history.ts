// Private to this browser: last few rounds and a personal best. No accounts, nothing leaves the machine.
import type { OfficerResult } from '../../../shared/types.ts';

export interface PastRound { id: string; caseNo: string; total: number; off: number }
export interface History { best: number; rounds: PastRound[] }
const KEY = 'bti.officer.v1';

const isRound = (r: Partial<PastRound> | null): r is PastRound =>
  typeof r?.id === 'string' && typeof r.caseNo === 'string' && typeof r.total === 'number' && typeof r.off === 'number';

export function readHistory(): History {
  try {
    const h = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (typeof h?.best === 'number' && Array.isArray(h.rounds)) return { best: h.best, rounds: h.rounds.filter(isRound) };
  } catch { /* first visit, or storage is blocked */ }
  return { best: 0, rounds: [] };
}
/** Returns the previous best, so the reveal can say whether this one beat it. Safe to call twice for one round. */
export function recordRound(caseNo: string, r: OfficerResult): number {
  const h = readHistory();
  if (h.rounds.some((x) => x.id === r.node.id)) return h.best;
  const next: History = {
    best: Math.max(h.best, r.score.total),
    rounds: [{ id: r.node.id, caseNo, total: r.score.total, off: Math.abs(r.eraGuess - r.originYear) }, ...h.rounds].slice(0, 5),
  };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  return h.best;
}

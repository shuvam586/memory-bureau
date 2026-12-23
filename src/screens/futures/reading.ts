// Which future does the sample look closest to? Pure and documented, because it is an approximation
// and the player is shown the working.
import type { AtlasNode } from '../../../shared/types.ts';
import { isConfidentWrong, missOf } from '../atlas/stats.ts';

export type FutureId = 'A' | 'B' | 'C';
export type Sample = Pick<AtlasNode, 'fictionScore' | 'belief' | 'confidence' | 'isDemo'>;

/** Below this many nodes we say "too few to say". */
export const MIN_SAMPLE = 20;
/** A truth band needs this many nodes before we look for camps inside it. */
export const MIN_BAND = 8;
/** Camps must sit at least this far apart in belief... */
export const MIN_GAP = 0.4;
/** ...and be this many times further apart than they are wide. Evenly scattered beliefs score about 3.5, a single
 *  bell-shaped crowd about 2.7, so 4.5 rejects both. */
export const MIN_SEPARATION = 4.5;
/** Points above and below which the smaller camp counts fully, or not at all. */
export const MINORITY = { none: 0.2, full: 0.4 } as const;
/** Two futures this near each other in distance are reported as a draw. */
export const DRAW = 0.06;

/** Where each future would sit: [mean miss, share confident and wrong, split], each 0..1. */
export const IDEAL: Record<FutureId, [number, number, number]> = {
  A: [0.15, 0, 0],      // close to the truth, nobody loudly wrong, one shared picture
  B: [0.65, 0.6, 0],    // most people far off, and sure about it, together
  C: [0.45, 0.4, 0.9],  // two tight camps disagreeing about the same kind of claim
};

/** Best cut of a sorted list into two groups, by least squared spread. */
export function twoCamps(beliefs: number[]) {
  const v = [...beliefs].sort((a, b) => a - b);
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const sse = (a: number[]) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0); };
  let cut = 1, best = Infinity;
  for (let i = 1; i < v.length; i++) { const e = sse(v.slice(0, i)) + sse(v.slice(i)); if (e < best) { best = e; cut = i; } }
  const lo = v.slice(0, cut), hi = v.slice(cut);
  const gap = mean(hi) - mean(lo), width = Math.sqrt((sse(lo) / lo.length + sse(hi) / hi.length) / 2);
  return { low: mean(lo), high: mean(hi), gap, separation: gap / Math.max(width, 0.02), minority: Math.min(lo.length, hi.length) / v.length };
}

/** 0 = one crowd, 1 = two even, tight, distant camps. */
export function campStrength(beliefs: number[]): number {
  if (beliefs.length < MIN_BAND) return 0;
  const c = twoCamps(beliefs);
  if (c.gap < MIN_GAP || c.separation < MIN_SEPARATION) return 0;
  return Math.min(1, Math.max(0, (c.minority - MINORITY.none) / (MINORITY.full - MINORITY.none)));
}

/**
 * Two-cluster split. The claims themselves are always in two heaps (records at 0, rumours at 1), so looking for
 * clusters in the whole chart would find two every time. Instead we compare like with like: within real, partly true
 * and fictional claims separately, do beliefs fall into two tight camps? Bands are averaged by size; small ones are skipped.
 */
export function splitOf(nodes: Sample[]): { split: number; judged: number } {
  const bands: number[][] = [[], [], []];
  for (const n of nodes) bands[n.fictionScore < 0.25 ? 0 : n.fictionScore > 0.75 ? 2 : 1].push(n.belief);
  const big = bands.filter((b) => b.length >= MIN_BAND), judged = big.reduce((s, b) => s + b.length, 0);
  return { split: judged ? big.reduce((s, b) => s + campStrength(b) * b.length, 0) / judged : 0, judged };
}

export interface Reading {
  n: number; enough: boolean;
  meanMiss: number; confidentWrong: number; split: number;
  /** 0..1, higher is closer. Null when there are too few nodes. */
  closeness: Record<FutureId, number> | null;
  closest: FutureId | null;
  /** Second future, when it is too close to call. */
  drawWith: FutureId | null;
}
export function readFuture(nodes: Sample[]): Reading {
  const n = nodes.length;
  const meanMiss = n ? nodes.reduce((s, d) => s + missOf(d), 0) / n : 0;
  const confidentWrong = n ? nodes.filter(isConfidentWrong).length / n : 0;
  const { split } = splitOf(nodes);
  const base = { n, meanMiss, confidentWrong, split };
  if (n < MIN_SAMPLE) return { ...base, enough: false, closeness: null, closest: null, drawWith: null };
  const here = [meanMiss, confidentWrong, split];
  const ranked = (Object.keys(IDEAL) as FutureId[])
    .map((id) => ({ id, d: Math.hypot(...IDEAL[id].map((v, i) => v - here[i])) }))
    .sort((a, b) => a.d - b.d);
  const closeness = Object.fromEntries(ranked.map((r) => [r.id, Math.max(0, 1 - r.d / Math.sqrt(3))])) as Record<FutureId, number>;
  return { ...base, enough: true, closeness, closest: ranked[0].id, drawWith: ranked[1].d - ranked[0].d < DRAW ? ranked[1].id : null };
}

/** Players are the evidence. The second reading adds demo nodes and must always be labelled as such. */
export const readBoth = (nodes: Sample[]) => ({ players: readFuture(nodes.filter((n) => !n.isDemo)), withDemo: readFuture(nodes), demo: nodes.filter((n) => n.isDemo).length });

import { describe, expect, it } from 'vitest';
import type { AtlasNode } from '../shared/types.ts';
import { constellation, contour, densityGrid, frameFor, px, py, radiusFor, readingOrder, step, swarm } from '../src/screens/atlas/geometry.ts';
import { beliefWords, isConfidentWrong, NO_FILTERS, passes, statsOf, truthWords } from '../src/screens/atlas/stats.ts';
import { MIN_SAMPLE, readBoth, readFuture, splitOf } from '../src/screens/futures/reading.ts';

const F = ['warm', 'uneasy', 'funny', 'nostalgic'] as const, C = ['everyday', 'technology', 'events', 'culture'] as const;
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }
type Pattern = 'A' | 'B' | 'C' | 'even' | 'unsure';
function make(n: number, pattern: Pattern, seed = 3): AtlasNode[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const fictionScore = i % 2; // always two heaps on x
    const right = pattern === 'A' ? 0.95 : pattern === 'B' ? 0.1 : 0.5;
    const conf = pattern === 'unsure' ? 0.5 + r() * 0.1 : 0.8 + r() * 0.2;
    const belief = pattern === 'even' ? r() : (fictionScore === 1) === (r() < right) ? conf : 1 - conf;
    return {
      id: `n${i}`, caseId: 'c', fictionScore, belief, confidence: Math.max(belief, 1 - belief), feeling: F[i % 4], mode: i % 3 ? 'officer' : 'traveller',
      eraErrorYears: 1, questionsAsked: 3, score: 500, isDemo: i % 5 === 0, category: C[i % 4], originYear: 1945 + (i * 7) % 88,
      createdAt: new Date(Date.UTC(2026, 0, 1) + i * 6e4).toISOString(),
    };
  });
}

describe('atlas geometry', () => {
  const f = frameFor(760), nodes = make(500, 'C'), r = radiusFor(500), ps = swarm(nodes, f, r);
  it('inscribes the square plot inside the inner ring', () => {
    expect(Math.hypot(f.half, f.half)).toBeLessThan(f.inner);
    expect(px(f, 0)).toBeLessThan(px(f, 1)); expect(py(f, 0)).toBeGreaterThan(py(f, 1));
  });
  it('keeps belief exact, keeps points in the plot and is deterministic', () => {
    for (const p of ps) {
      expect(p.y).toBe(py(f, p.node.belief));
      expect(Math.abs(p.x - f.c) + r).toBeLessThanOrEqual(f.half + 0.001);
    }
    expect(swarm([...nodes].reverse(), f, r)).toEqual(ps);
  });
  it('separates points when there is room, and never moves old ones for a new one', () => {
    const few = swarm(make(30, 'C'), f, 5);
    for (const a of few) for (const b of few) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(9.9);
    expect(swarm(nodes, f, r).slice(0, 499)).toEqual(swarm(nodes.slice(0, 499), f, r));
  });
  it('walks every point with Up, and hops columns with Right', () => {
    const order = readingOrder(ps), seen = new Set([order[0].node.id]);
    let cur = order[0];
    for (let i = 0; i < 600; i++) { cur = step(order, cur.node.id, 'ArrowUp')!; seen.add(cur.node.id); }
    expect(seen.size).toBe(500);
    expect(step(order, order[0].node.id, 'ArrowRight')!.node.fictionScore).toBe(1);
    expect(step(order, order[0].node.id, 'ArrowLeft')).toBe(order[0]);
    expect(step([], 'x', 'ArrowUp')).toBeNull();
  });
  it('draws closed contours around the densest place', () => {
    const g = densityGrid([{ fictionScore: 1, belief: 0 }]), rings = contour(g, g.max / 2);
    expect(rings).toHaveLength(1);
    const mean = (k: 0 | 1) => rings[0].reduce((s, p) => s + p[k], 0) / rings[0].length;
    expect(mean(0)).toBeCloseTo(1, 1); expect(mean(1)).toBeCloseTo(0, 1);
    expect(densityGrid([]).max).toBe(0);
  });
  it('keeps constellation lines short', () => {
    const { stars, lines } = constellation(ps, 24, 70);
    expect(stars.length).toBeGreaterThan(10); expect(lines.length).toBeGreaterThan(5);
    for (const [a, b] of lines) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThanOrEqual(70);
  });
});

describe('atlas stats', () => {
  it('filters by decade, mode, category and origin', () => {
    const all = make(100, 'A');
    expect(all.filter(passes(NO_FILTERS))).toHaveLength(100);
    expect(all.filter(passes({ ...NO_FILTERS, from: 1980, to: 1990 })).every((n) => n.originYear >= 1980 && n.originYear < 2000)).toBe(true);
    expect(all.filter(passes({ ...NO_FILTERS, who: 'demo' }))).toHaveLength(20);
    expect(all.filter(passes({ ...NO_FILTERS, mode: 'traveller', category: 'events' })).every((n) => n.mode === 'traveller' && n.category === 'events')).toBe(true);
  });
  it('measures the miss and handles nothing', () => {
    expect(statsOf([])).toMatchObject({ n: 0, meanMiss: null, confidentWrongShare: null, from: null });
    const [a, b] = make(2, 'A');
    const s = statsOf([{ ...a, fictionScore: 0, belief: 0.9, confidence: 0.9 }, { ...b, fictionScore: 1, belief: 0.9, confidence: 0.9 }]);
    expect(s.meanMiss).toBeCloseTo(0.5); expect(s.confidentWrong).toBe(1);
    expect(isConfidentWrong({ fictionScore: 0, belief: 0.6, confidence: 0.6 })).toBe(false);
  });
  it('speaks plainly', () => {
    expect(beliefWords(0.2)).toBe('80% sure it was real'); expect(beliefWords(0.5)).toBe('split down the middle');
    expect(truthWords(0.6)).toContain('60% fiction');
  });
});

describe('futures reading', () => {
  for (const id of ['A', 'B', 'C'] as const) it(`recognises scenario ${id}`, () => {
    for (let seed = 1; seed <= 12; seed++) { const r = readFuture(make(120, id, seed)); expect(r.closest).toBe(id); expect(r.drawWith).toBeNull(); }
  });
  it('does not mistake two heaps of claims, scatter or shared doubt for two camps', () => {
    for (const p of ['A', 'even', 'unsure'] as const) for (let seed = 1; seed <= 12; seed++) expect(splitOf(make(160, p, seed)).split, `${p} ${seed}`).toBe(0);
  });
  it('finds two camps when each is internally consistent', () => expect(splitOf(make(120, 'C')).split).toBeGreaterThan(0.8));
  it('declines below the minimum sample', () => {
    expect(readFuture(make(MIN_SAMPLE - 1, 'A'))).toMatchObject({ enough: false, closest: null, closeness: null });
    expect(readFuture([])).toMatchObject({ n: 0, enough: false, meanMiss: 0 });
  });
  it('never lets demo nodes speak for players', () => {
    const demo = make(60, 'B').map((n) => ({ ...n, isDemo: true })), few = make(5, 'A').map((n) => ({ ...n, isDemo: false }));
    const r = readBoth([...demo, ...few]);
    expect(r.players).toMatchObject({ n: 5, enough: false, closest: null });
    expect(r.withDemo).toMatchObject({ n: 65, closest: 'B' }); expect(r.demo).toBe(60);
  });
});

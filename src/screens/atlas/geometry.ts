// Pure geometry for the Memory Atlas. No DOM, no React.
import type { AtlasNode } from '../../../shared/types.ts';

export interface Frame { size: number; c: number; R: number; band: number; inner: number; half: number; data: number; compact: boolean }

/** A square plot inscribed in the inner ring. `data` is half the width of the 0..1 domain; the rest is margin for nudged points. */
export function frameFor(size: number, compact = false): Frame {
  const R = size / 2 - 3;
  const band = compact ? 25 : Math.min(44, Math.max(30, size * 0.053));
  const inner = R - band - 4;
  const half = inner * Math.SQRT1_2 * 0.985;
  return { size, c: size / 2, R, band, inner, half, data: half * 0.8, compact };
}
export const px = (f: Frame, truth: number) => f.c + (truth * 2 - 1) * f.data;
export const py = (f: Frame, belief: number) => f.c - (belief * 2 - 1) * f.data;

export type Shape = 'real' | 'partial' | 'fiction';
export const shapeOf = (score: number): Shape => (score < 0.25 ? 'real' : score > 0.75 ? 'fiction' : 'partial');

const DAY = [[163, 25, 91], [122, 42, 154], [69, 49, 201]];
const NIGHT = [[255, 143, 184], [217, 163, 255], [160, 178, 255]];
/** Memory scale, matching --mem-real, --mem-partial, --mem-fiction. Night steps are lighter, for the ink disk. */
export function memColour(score: number, night = false): string {
  const s = night ? NIGHT : DAY, t = Math.min(1, Math.max(0, score)) * 2, i = t < 1 ? 0 : 1, k = t - i;
  return `rgb(${s[i].map((v, j) => Math.round(v + (s[i + 1][j] - v) * k)).join(' ')})`;
}

export interface Placed { node: AtlasNode; x: number; y: number; nudge: number }
export const radiusFor = (n: number, compact = false) => (n > 320 ? 3.5 : n > 140 ? 4.6 : 5.6) * (compact ? 0.86 : 1);

/**
 * Deterministic beeswarm. Height (belief) is always exact; points only ever move sideways.
 * Older nodes are placed first, so a newly filed node never pushes an old one.
 * If a row is full, the point takes the roomiest spot and overlaps.
 */
export function swarm(nodes: AtlasNode[], f: Frame, r: number): Placed[] {
  const gap = r * 2 + 1.5, limit = f.half - f.data - r, step = gap / 2;
  const order = [...nodes].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const cells = new Map<string, Placed[]>();
  const key = (x: number, y: number) => `${Math.floor(x / gap)},${Math.floor(y / gap)}`;
  const crowd = (x: number, y: number) => {
    let near = Infinity;
    const cx = Math.floor(x / gap), cy = Math.floor(y / gap);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const o of cells.get(`${cx + i},${cy + j}`) ?? []) near = Math.min(near, Math.hypot(o.x - x, o.y - y));
    return near;
  };
  return order.map((node) => {
    const x0 = px(f, node.fictionScore), y = py(f, node.belief);
    let best = 0, room = -1;
    for (let k = 0; k * step <= limit; k++) {
      let done = false;
      for (const d of k ? [k * step, -k * step] : [0]) {
        const near = crowd(x0 + d, y);
        if (near > room) { room = near; best = d; }
        if (near >= gap) { done = true; break; }
      }
      if (done) break;
    }
    const p = { node, x: x0 + best, y, nudge: best };
    const k = key(p.x, p.y);
    cells.set(k, [...(cells.get(k) ?? []), p]);
    return p;
  });
}

export function nearest(points: Placed[], x: number, y: number, max: number): Placed | null {
  let best: Placed | null = null, d = max;
  for (const p of points) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = p; } }
  return best;
}

/** Reading order for the keyboard: column by column from real to fiction, belief rising within each. */
export const readingOrder = (ps: Placed[]) => [...ps].sort((a, b) =>
  a.node.fictionScore - b.node.fictionScore || a.node.belief - b.node.belief || a.x - b.x || a.node.id.localeCompare(b.node.id));

/** Up and Down walk every point in reading order; Left and Right hop to the closest belief in the next column. */
export function step(order: Placed[], id: string, key: string): Placed | null {
  const i = order.findIndex((p) => p.node.id === id);
  if (i < 0) return order[0] ?? null;
  if (key === 'Home') return order[0];
  if (key === 'End') return order[order.length - 1];
  if (key === 'ArrowUp') return order[i + 1] ?? order[i];
  if (key === 'ArrowDown') return order[i - 1] ?? order[i];
  const here = order[i].node, right = key === 'ArrowRight';
  const xs = order.map((p) => p.node.fictionScore).filter((v) => (right ? v > here.fictionScore : v < here.fictionScore));
  if (!xs.length) return order[i];
  const col = right ? Math.min(...xs) : Math.max(...xs);
  return order.filter((p) => p.node.fictionScore === col)
    .reduce((a, b) => (Math.abs(b.node.belief - here.belief) < Math.abs(a.node.belief - here.belief) ? b : a));
}

// ---------- Full Moon ----------
export interface Grid { n: number; lo: number; hi: number; v: Float64Array; max: number }
/** Gaussian density over the exact values (not the nudged positions). The outer edge is zero, so every contour closes. */
export function densityGrid(nodes: Pick<AtlasNode, 'fictionScore' | 'belief'>[], n = 56, sigma = 0.075): Grid {
  const lo = -0.24, hi = 1.24, v = new Float64Array(n * n), at = (i: number) => lo + ((hi - lo) * i) / (n - 1);
  for (const d of nodes) {
    const gx = Array.from({ length: n }, (_, i) => Math.exp(-((at(i) - d.fictionScore) ** 2) / (2 * sigma * sigma)));
    const gy = Array.from({ length: n }, (_, i) => Math.exp(-((at(i) - d.belief) ** 2) / (2 * sigma * sigma)));
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) v[j * n + i] += gx[i] * gy[j];
  }
  return { n, lo, hi, v, max: v.reduce((a, b) => Math.max(a, b), 0) };
}

/** Marching squares, stitched into closed rings of [truth, belief] pairs. */
export function contour(g: Grid, level: number): [number, number][][] {
  const { n, v } = g, unit = (g.hi - g.lo) / (n - 1);
  const pts = new Map<string, [number, number]>(), next = new Map<string, string[]>();
  const edge = (i: number, j: number, horizontal: boolean) => {
    const k = `${i},${j},${horizontal ? 'h' : 'v'}`;
    if (!pts.has(k)) {
      const a = v[j * n + i], b = horizontal ? v[j * n + i + 1] : v[(j + 1) * n + i], t = (level - a) / (b - a);
      pts.set(k, [g.lo + unit * (i + (horizontal ? t : 0)), g.lo + unit * (j + (horizontal ? 0 : t))]);
    }
    return k;
  };
  const link = (a: string, b: string) => { next.set(a, [...(next.get(a) ?? []), b]); next.set(b, [...(next.get(b) ?? []), a]); };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const on = [v[j * n + i], v[j * n + i + 1], v[(j + 1) * n + i + 1], v[(j + 1) * n + i]].map((q) => q >= level);
    const e: string[] = [];
    if (on[0] !== on[1]) e.push(edge(i, j, true));
    if (on[1] !== on[2]) e.push(edge(i + 1, j, false));
    if (on[2] !== on[3]) e.push(edge(i, j + 1, true));
    if (on[3] !== on[0]) e.push(edge(i, j, false));
    if (e.length === 2) link(e[0], e[1]);
    if (e.length === 4) { if (on[0]) { link(e[0], e[1]); link(e[2], e[3]); } else { link(e[3], e[0]); link(e[1], e[2]); } }
  }
  const rings: [number, number][][] = [], seen = new Set<string>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const ring: [number, number][] = [];
    let cur: string | undefined = start;
    while (cur) { seen.add(cur); ring.push(pts.get(cur)!); cur = next.get(cur)!.find((q) => !seen.has(q)); }
    if (ring.length > 2) rings.push(ring);
  }
  return rings;
}

/**
 * Constellation: thin the crowd to well-spaced stars, then join each pair that has no third star
 * between them (a relative neighbourhood graph). It shows shape only; a line is not a relationship.
 */
export function constellation(ps: Placed[], spacing: number, reach: number): { stars: Placed[]; lines: [Placed, Placed][] } {
  const stars: Placed[] = [];
  for (const p of ps) if (stars.every((s) => Math.hypot(s.x - p.x, s.y - p.y) >= spacing)) stars.push(p);
  const lines: [Placed, Placed][] = [];
  for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
    const a = stars[i], b = stars[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d <= reach && !stars.some((c) => c !== a && c !== b && Math.hypot(a.x - c.x, a.y - c.y) < d && Math.hypot(b.x - c.x, b.y - c.y) < d)) lines.push([a, b]);
  }
  return { stars, lines };
}

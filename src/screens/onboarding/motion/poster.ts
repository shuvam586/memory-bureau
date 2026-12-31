// The choreography: capsules on a square module, five cells across and nine along. Four posters, each held for a
// beat, and the springs between them. Positions are cell centres, so .5 is a joint and radius 1 covers four cells.
export const PERIOD = 6400;
const BEAT = PERIOD / 4;

type Pose = [ax: number, ay: number, bx: number, by: number, r?: number];
type Part = [ink: string, a: Pose, b: Pose, c: Pose, d: Pose];
const RED = '#ff3426', YELLOW = '#ffcb05', BLUE = '#1f5bff', PURPLE = '#8a3ffc', PINK = '#ff6fb5', ORANGE = '#ff7a1a';
const dot = (x: number, y: number, r?: number): Pose => [x, y, x, y, r];

/** Shapes in one layer melt into each other; the three layers multiply. Routes keep blue and purple clear of yellow. */
const LAYERS: Part[][] = [[
  [YELLOW, dot(.5, .5, 1), dot(2.5, .5, 1), dot(2.5, 2.5, 1), dot(.5, 2.5, 1)],
  [RED, [0, 2, 0, 4], [0, 0, 0, 1], dot(0, 0), [0, 0, 0, 1]],
  [YELLOW, dot(1, 3), dot(3, 3), dot(3, 4), dot(3, 3)],
  [RED, [2, 7, 3, 7], [0, 7, 1, 7], [1, 7, 2, 7], [1, 7, 3, 7]],
  [YELLOW, dot(1, 7), dot(3, 7), dot(3, 6), dot(1, 6)],
  [RED, dot(4, 0), dot(4, 2), dot(4, 0), dot(4, 0)],
  [YELLOW, [4, 5, 4, 6], [4, 7, 4, 8], dot(4, 7), [4, 6, 4, 7]],
], [
  [BLUE, [1, 2, 3, 2], [0, 2, 1, 2], [0, 1, 1, 1], [2, 1, 3, 1]],
  [BLUE, [4, 1, 4, 2], [4, 0, 4, 1], [4, 1, 4, 2], dot(4, 2)],
  [PURPLE, dot(2.5, 4.5, 1), dot(.5, 4.5, 1), dot(1.5, 4.5, 1), dot(1.5, 4.5, 1)],
  [BLUE, [0, 8, 1, 8], [2, 8, 3, 8], [0, 8, 3, 8], [0, 8, 2, 8]],
  [PURPLE, [0, 6, 0, 7], dot(0, 6), [0, 4, 0, 5], [0, 4, 0, 6]],
  [BLUE, dot(4, 8), dot(4, 5), dot(4, 5), dot(4, 8)],
  [PURPLE, dot(4, 3), dot(4, 4), [4, 3, 4, 4], dot(4, 4)],
], [
  [PINK, [2, 0, 2, 2], dot(2, 2), [0, 2, 1, 2], [2, 2, 3, 2]],
  [PINK, dot(3, 2), dot(3, 2), [2, 0, 3, 0], [3, 0, 3, 1]],
  [ORANGE, dot(3, 0), dot(1, 0), dot(1, 0), dot(2, 0)],
  [PINK, [1, 5, 3, 5], [1, 5, 2, 5], [2, 5, 2, 6], dot(2, 5)],
  [PINK, dot(0, 5), dot(3, 5), dot(3, 5), dot(3, 5)],
  [ORANGE, dot(3, 8), dot(3, 6), dot(1, 6), dot(3, 6)],
  [ORANGE, dot(4, 7), dot(4, 6), dot(4, 6), dot(4, 5)],
], [ // frosted glass
  ['#ffffff', dot(1.5, 3.5, 1), dot(1.5, 5.5, 1), dot(1.5, 7.5, 1), dot(1.5, 5.5, 1)],
  ['#ffffff', [3, 6, 3, 8], [3, 3, 3, 5], [1, 3, 3, 3], [3, 3, 3, 4]],
  ['#ffffff', dot(1, 1), dot(3, 1), dot(3, 2), dot(1, 2)],
]];
export const PER_LAYER = 7, INKS = 21, GLASS = 3, COUNT = INKS + GLASS;
const parts = LAYERS.flat();
export const COLOURS = parts.map(([ink]) => ink);

/** A plucked spring from 0 to 1 that starts at rest and has fully settled at x = 1. */
export function spring(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-6.5 * x) * (Math.cos(8 * x) + 0.8125 * Math.sin(8 * x)) * (1 - x * x);
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Every shape at time t: ax, ay, bx, by, r. Repeats exactly every PERIOD. */
export function sample(t: number, out: Float32Array): Float32Array {
  const at = ((t % PERIOD) + PERIOD) % PERIOD, k = Math.floor(at / BEAT), ms = at - k * BEAT;
  parts.forEach((part, i) => {
    const p = part[1 + k] as Pose, q = part[1 + ((k + 1) % 4)] as Pose;
    const dx = q[0] + q[2] - p[0] - p[2], dy = q[1] + q[3] - p[1] - p[3];
    const aLeads = (p[0] - p[2]) * dx + (p[1] - p[3]) * dy >= 0; // the front end goes first, the tail catches up
    const wait = 170 + 26 * ((p[0] + p[1]) % 9); // a wave from the top left corner
    const lead = spring((ms - wait) / 1000), tail = spring((ms - wait - 170) / 1000);
    const a = aLeads ? lead : tail, b = aLeads ? tail : lead;
    out.set([mix(p[0], q[0], a), mix(p[1], q[1], a), mix(p[2], q[2], b), mix(p[3], q[3], b), mix(p[4] ?? .5, q[4] ?? .5, lead)], i * 5);
  });
  return out;
}

/** The module: five cells across the short side, or four on tall phones, always covering the long side.
    With four, the fifth column stands further off so that nothing leaks in over the edge. */
export function module(w: number, h: number): { cell: number; wide: boolean; four: boolean } {
  const long = Math.max(w, h), short = Math.min(w, h);
  const four = long / short > 1.85;
  return { cell: Math.max(short / (four ? 4 : 5), long / 9), wide: w > h, four };
}

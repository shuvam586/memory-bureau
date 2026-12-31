export const REST = -14.04; // degrees on the dial, which the art tilts: it reads as -14.9 on screen

const between = (a: number, b: number) => a + Math.random() * (b - a);

/** A compass needle that has lost north. Angles in degrees, seconds in; the caller supplies the frames. */
export function createNeedle() {
  let a = REST, v = 0, spinning = false, left = 0;
  let beat: { kind: 'drive'; want: number; grip: number } | { kind: 'hunt'; aim: number; k: number; c: number } = { kind: 'drive', want: 0, grip: 1 };
  let goal: number | null = REST, coast = 0;

  const nextBeat = () => {
    if (Math.random() < .3) { beat = { kind: 'hunt', aim: a + between(-170, 170), k: between(180, 420), c: between(3, 8) }; left = between(.3, .6); return; }
    const dir = Math.random() < .62 ? -Math.sign(v || 1) : Math.sign(v || 1);
    beat = { kind: 'drive', want: dir * between(650, 1650), grip: between(4, 13) }; left = between(.22, .85);
  };
  const tick = (dt: number) => {
    if (spinning) {
      if ((left -= dt) <= 0) nextBeat();
      v += beat.kind === 'drive' ? (beat.want - v) * (1 - Math.exp(-dt * beat.grip)) : (-beat.k * (a - beat.aim) - beat.c * v) * dt;
    } else if (coast) { // run down so that it would come to a stop exactly at rest, then let the magnet take over
      v *= Math.exp(-dt * coast);
      if (Math.abs(v) < 210) coast = 0;
    } else v += (-44 * (a - goal!) - 2.9 * v) * dt;
    a += v * dt;
  };

  return {
    get angle() { return a; },
    get settled() { return !spinning && !coast && Math.abs(v) < .4 && Math.abs(a - goal!) < .04; },
    rest() { a = goal = REST; v = coast = 0; spinning = false; },
    spin(on: boolean) {
      if (on === spinning) return;
      spinning = on; left = 0;
      if (on) return;
      if (Math.abs(v) < 210) { goal = REST + 360 * Math.round((a - REST) / 360); coast = 0; return; }
      const dir = Math.sign(v), turns = (a + v / 2.1 - REST) / 360;
      goal = REST + 360 * (dir > 0 ? Math.ceil(turns) : Math.floor(turns));
      coast = v / (goal - a);
    },
    step(dt: number) { for (let n = Math.ceil(dt * 240), i = 0; i < n; i++) tick(dt / n); },
  };
}

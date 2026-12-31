import { useEffect, useRef } from 'react';

/* Drawn on the 800 square of the eye artwork. `shut` runs from 0 (open) to 1: the upper lid is one curve whose handle
   drops onto the lower lid's, and the lashes ride on it and swing down. */
const L = 196.5, R = 603.5, M = 408, OPEN = 220, LOW = 562;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const LASHES = [ // t along the lid, offset of the root, then the lash itself while open
  { t: .171, off: -5, x: -60, y: -64.5 }, { t: .335, off: -7, x: -36, y: -82.5 }, { t: .5, off: -9, x: 0, y: -87 },
  { t: .665, off: -7, x: 36, y: -82.5 }, { t: .829, off: -5, x: 60, y: -64.5 },
];
// Carved edge: the first layer is the shaded lip, each later one is slimmer and lower.
const LAYERS = [{ c: '#d6b987', w: 11, y: 0 }, { c: '#e0caa0', w: 9.7, y: 1 }, { c: '#eadcc2', w: 7.8, y: 2 }, { c: '#f3ede3', w: 5.6, y: 2.9 }];

const lidAt = (t: number, h: number) => ({ x: lerp(L, R, t), y: M + 2 * t * (1 - t) * (h - M), slope: 2 * (1 - 2 * t) * (h - M) / (R - L) });
const lids = (shut: number) => {
  const h = lerp(OPEN, LOW, shut), dip = shut * 9;
  return `M${L} ${M}Q400 ${h} ${R} ${M}Q400 ${LOW} ${L} ${M}ZM200 ${328 + dip * .4}Q400 ${210 + dip * 2} 600 ${328 + dip * .4}`;
};
const inside = (shut: number) => `M${L} ${M}Q400 ${lerp(OPEN, LOW, shut)} ${R} ${M}Q400 ${LOW} ${L} ${M}Z`;
// The empty corners keep a lash's painted area the same size all through a blink. Without them its tips can leave specks behind.
const BOUNDS = 'M150 180L150 180M650 620L650 620';
const lashes = (shut: number, i: number) => BOUNDS + LASHES.map(({ t, off, x, y }) => {
  const thin = i * .75;
  const p = lidAt(t, lerp(OPEN, LOW, shut)), n = Math.hypot(1, p.slope), hw = 8.3 - thin, ux = hw / n, uy = hw * p.slope / n;
  const bx = p.x, by = p.y + lerp(off, 6, shut) - LAYERS[i].y * .7, k = 1 - thin * .05;
  return `M${bx - ux} ${by - uy}L${bx + lerp(x, x * .9, shut) * k} ${by + lerp(y, -y * .62, shut) * k}L${bx + ux} ${by + uy}Z`;
}).join('');
const PUPIL = 'M400 347 A45.5 45.5 0 1 0 444.3 391 A20.4 20.4 0 0 1 415.5 362.6 Q409 351 400 347Z';

export function Eye({ awake }: { awake: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current!, q = (s: string) => [...el.querySelectorAll<SVGElement>(s)];
    const lid = q('.cp-lid'), lash = q('.cp-lash'), clip = q('.cp-inside')[0], iris = q('.cp-iris'), pupil = q('.cp-pupil');
    const blink = (s: number) => {
      const d = lids(s);
      lid.forEach((n) => n.setAttribute('d', d)); lash.forEach((n, i) => n.setAttribute('d', lashes(s, i)));
      clip.setAttribute('d', inside(s));
    };
    const look = (g: number) => { iris.forEach((n) => n.setAttribute('transform', `translate(${g * .7} 0)`)); pupil.forEach((n) => n.setAttribute('transform', `translate(${g} 0)`)); };
    blink(0); look(0);
    if (!awake) return;
    let raf = 0, timer = 0, gaze = 0;
    const tween = (ms: number, draw: (t: number) => void) => new Promise<void>((done) => {
      const t0 = performance.now();
      const f = (now: number) => { const t = Math.min(1, Math.max(0, (now - t0) / ms)); draw(t); if (t < 1) raf = requestAnimationFrame(f); else done(); };
      raf = requestAnimationFrame(f);
    });
    const wait = (ms: number) => new Promise<void>((done) => { timer = window.setTimeout(done, ms); });
    const shutOnce = async () => { await tween(130, (t) => blink(t * t * (3 - 2 * t))); await wait(45); await tween(240, (t) => blink((1 - t) ** 2.4)); };
    const gazeTo = async (g: number) => { const from = gaze; gaze = g; await tween(200, (t) => look(lerp(from, g, 1 - (1 - t) ** 3))); };
    // A click cuts the current rest short. One that lands during a blink is kept for straight after it.
    let alive = true, poked = false, rouse = () => {};
    const rest = async (ms: number) => { if (!poked) await Promise.race([wait(ms), new Promise<void>((done) => { rouse = done; })]); clearTimeout(timer); };
    const poke = () => { poked = true; rouse(); };
    el.addEventListener('click', poke);
    const live = async () => {
      await rest(1500); // the first one lands just after the compass has turned over
      while (alive) {
        const asked = poked;
        poked = false;
        await shutOnce();
        if (!asked && Math.random() < .28) { await wait(90); await shutOnce(); }
        let pause = 2500 + Math.random() * 3500;
        if (Math.random() < .45) { await rest(700); if (!poked) { await gazeTo((Math.random() < .5 ? -1 : 1) * (9 + Math.random() * 6)); await rest(900); const back = gazeTo(0); if (!poked) await back; } pause = Math.max(600, pause - 2000); }
        await rest(pause);
      }
    };
    void live();
    return () => { alive = false; el.removeEventListener('click', poke); cancelAnimationFrame(raf); clearTimeout(timer); blink(0); look(0); };
  }, [awake]);

  return (
    <>
    <svg className="cp-art cp-eye" viewBox="0 0 704 704" ref={svg}>
      <defs><clipPath id="cp-eye-inside"><path className="cp-inside" d={inside(0)} /></clipPath><clipPath id="cp-eye-pupil"><path d={PUPIL} /></clipPath></defs>
      <g transform="translate(-37.45 -42) scale(.9914)" strokeLinejoin="round" strokeLinecap="round">
        <ellipse className="cp-poke" cx="400" cy="380" rx="225" ry="180" fill="none" pointerEvents={awake ? 'all' : 'none'} />
        {LAYERS.map((l, i) => (
          <g key={i} transform={`translate(0 ${l.y})`} fill="none" stroke={l.c} strokeWidth={l.w}>
            <path className="cp-lash" d={lashes(0, i)} fill={l.c} stroke="none" />
            <g clipPath="url(#cp-eye-inside)">
              <circle className="cp-iris" cx="400" cy="392" r="91.5" />
              <g className="cp-pupil"><g clipPath="url(#cp-eye-pupil)" transform={`translate(0 ${-l.y})`}><path d={PUPIL} fill={l.c} stroke="none" transform={`translate(0 ${l.y * 1.9})`} /></g></g>
            </g>
            <path className="cp-lid" d={lids(0)} />
          </g>
        ))}
      </g>
    </svg>
    <svg className="cp-art cp-lit" viewBox="0 0 704 704">
      <defs><radialGradient id="cp-lit-pool"><stop offset="0" stopColor="#ffd98a" stopOpacity=".95" /><stop offset=".35" stopColor="#ff9f2e" stopOpacity=".7" /><stop offset="1" stopColor="#ff7a12" stopOpacity="0" /></radialGradient>
        <linearGradient id="cp-lit-rim" gradientUnits="userSpaceOnUse" x1="686" y1="400" x2="545" y2="625"><stop offset="0" stopColor="#b4491f" stopOpacity="0" /><stop offset=".25" stopColor="#b0431b" /><stop offset=".75" stopColor="#a83a14" /><stop offset="1" stopColor="#a83a14" stopOpacity="0" /></linearGradient></defs>
      {/* The crown has moved to the side of the case, so its shadow leaves the rim. */}
      <path d="M681 380A331 320 0 0 1 530 622" fill="none" stroke="url(#cp-lit-rim)" strokeWidth="24" />
      <ellipse cx="359" cy="346" rx="300" ry="265" fill="url(#cp-lit-pool)" />
      <g transform="translate(-37.45 -42) scale(.9914)" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {[['#ff8a1c', 38, .16], ['#ff9f2e', 27, .28], ['#ffb84d', 18, .5], ['#ffe3a0', 11, 1], ['#fffbea', 6, 1]].map(([c, w, o]) => (
          <g key={w} stroke={c as string} strokeWidth={w} opacity={o}>
            <path d={lids(0)} /><path d={lashes(0, 0).slice(BOUNDS.length)} fill={c as string} strokeWidth={Math.max(0, +w - 11)} />
            <g clipPath="url(#cp-eye-inside)"><circle cx="400" cy="392" r="91.5" /><path d={PUPIL} fill={c as string} strokeWidth={Math.max(0, +w - 11)} /></g>
          </g>
        ))}
      </g>
    </svg>
    </>
  );
}

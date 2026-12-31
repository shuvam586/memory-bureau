import { useEffect, useRef, useState } from 'react';
import { Crown, Hub, Needle, ringPath } from './art.tsx';
import { Eye } from './Eye.tsx';
import { createNeedle } from './needle.ts';
import './compass.css';

interface Props { spinning: boolean; flipped: boolean; projecting: boolean; reduced: boolean }
// It turns about the line through its crown, the way it would between two fingers, so crown and ring stay lower right.
const AXIS = '.872, .489, 0';
const EDGE = 11; // discs stacked between the faces: the solid case, seen only while it is off the flat
const FLAT = 75; // degrees it tips back to lie on the table as the card's lamp

export function Compass(p: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [rest] = useState(p.flipped ? 'back' : 'front'); // only the first value: the engine owns this attribute, or the new face would flash before the turn
  const engine = useRef<ReturnType<typeof createEngine> | null>(null);
  useEffect(() => { const e = engine.current = createEngine(root.current!, p); return () => { e.stop(); engine.current = null; }; }, []);
  useEffect(() => { engine.current?.set(p); }, [p.spinning, p.flipped, p.projecting, p.reduced]);
  return (
    <div className="cp" ref={root} aria-hidden data-rest={rest} data-reduced={p.reduced || undefined} data-lit={p.projecting || undefined}>
      <div className="cp-body">
        <div className="cp-face cp-back"><Eye awake={p.flipped && !p.projecting && !p.reduced} /><i className="cp-shade" /></div>
        {Array.from({ length: EDGE }, (_, i) => <i key={i} className="cp-edge" style={{ '--t': i / (EDGE - 1) } as React.CSSProperties} />)}
        <i className="cp-core" />
        <div className="cp-face cp-front">
          <div className="cp-dial"><Needle shadow /><Needle /></div>
          <Hub /><i className="cp-shade" />
        </div>
      </div>
      <Crown />
    </div>
  );
}

/** One of the two swings, in degrees. The hand moves at a steady rate and the compass follows it on a spring, so the turn
    can be read and still lands with some give. */
function createSwing(at: number, rate: number) {
  let hand = at, a = at, v = 0;
  return {
    get at() { return a; },
    still: (end: number) => a === end && v === 0,
    jump(to: number) { hand = a = to; v = 0; },
    step(dt: number, end: number) {
      hand += Math.max(-rate * dt, Math.min(rate * dt, end - hand));
      for (let i = 0; i < 4; i++) { v += (-150 * (a - hand) - 16.5 * v) * dt / 4; a += v * dt / 4; }
      if (hand === end && Math.abs(a - end) < .08 && Math.abs(v) < 1.5) { a = end; v = 0; }
    },
  };
}

/** One loop for the needle, the turn and the tip. It writes transforms straight to the elements and stops when all are still. */
function createEngine(root: HTMLElement, start: Props) {
  const $ = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  const [body] = $('.cp-body'), [ring] = $('.cp-ring'), [crown] = $('.cp-crown'), needles = $('.cp-needle'), shades = $('.cp-shade');
  const wires = $('.cp-ring .cp-wire'), [hole] = $('.cp-hole');
  const needle = createNeedle();
  const ends = (q: Props) => [q.flipped ? 180 : 0, q.projecting ? FLAT : 0];
  let raf = 0, last = 0, p = start, warm = 24; // frames to hold the 3D layers up, so their slow first paint is over before the turn
  const turn = createSwing(ends(p)[0], 330), tip = createSwing(ends(p)[1], 150);
  const still = () => turn.still(ends(p)[0]) && tip.still(ends(p)[1]);

  const paintNeedle = () => { for (const n of needles) n.style.transform = `rotate(${needle.angle.toFixed(2)}deg)`; };
  const paintCase = () => {
    const flat = still() && !warm;
    if (flat) root.dataset.rest = p.projecting ? 'lamp' : p.flipped ? 'back' : 'front'; else delete root.dataset.rest;
    const rad = turn.at * Math.PI / 180, side = Math.abs(Math.sin(rad)), lean = tip.at * Math.PI / 180, sin = Math.sin(lean), cos = Math.cos(lean);
    // It is seen from further and further away as it lies down, so it can come to rest in plain 2D (see the lamp in the css).
    const far = 1 - Math.min(1, tip.at / FLAT);
    root.style.perspective = far === 1 ? '' : far ? `${(300 / far).toFixed(1)}cqw` : 'none';
    // The upper face, not the middle of the case, stays on the centre of the box.
    body.style.transform = flat ? '' : `rotateX(${tip.at.toFixed(2)}deg) translateZ(calc(var(--cp-thick) * ${(-Math.abs(Math.cos(rad)) / 2).toFixed(4)})) rotate3d(${AXIS}, ${turn.at.toFixed(2)}deg)`;
    ring.style.transform = flat ? '' : `rotate3d(${AXIS}, ${(Math.sin(rad) * 38).toFixed(2)}deg)`; // it hangs loose: it swings out and drops back
    for (const s of shades) s.style.opacity = (side * side * .5).toFixed(3);
    // The crown is round, so it is never squashed: it rides on the point of the rim where it is fixed and turns with the axis.
    const near = 1 / (1 - 168 * sin * far / 2064), x = 307 * (near - 1), y = (168 * cos + 41 * sin) * near - 168;
    crown.style.transform = lean ? `translate(${(x / 7.04).toFixed(3)}%, ${(y / 7.04).toFixed(3)}%) rotate(${(Math.atan2(.489 * cos, .872) * 180 / Math.PI - 29.28).toFixed(2)}deg)` : '';
    bend(lean);
  };
  let bent = 0;
  const bend = (lean: number) => { // the ring lies down with the case; its wire keeps its thickness, which a transform would flatten
    if (lean === bent) return;
    bent = lean;
    const d = ringPath(Math.cos(lean), 29.28 - Math.atan2(.489 * Math.cos(lean), .872) * 180 / Math.PI);
    for (const w of wires) w.setAttribute('d', d);
    hole.style.opacity = String(Math.max(0, 1 - lean * 2));
  };
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, .12), [flip, flat] = ends(p); last = now;
    if (!needle.settled) { needle.step(dt); if (needle.settled) needle.rest(); paintNeedle(); }
    if (!still() || warm) { if (warm) warm--; for (let n = Math.ceil(dt / .034), i = 0; i < n; i++) { turn.step(dt / n, flip); tip.step(dt / n, flat); } paintCase(); }
    raf = needle.settled && still() && !warm ? 0 : requestAnimationFrame(frame);
    if (!raf) root.classList.remove('cp-live');
  };
  const wake = () => { if (!raf && !document.hidden && !p.reduced) { root.classList.add('cp-live'); last = performance.now(); raf = requestAnimationFrame(frame); } };
  const sleep = () => { cancelAnimationFrame(raf); raf = 0; root.classList.remove('cp-live'); };
  const seen = () => { if (document.hidden) sleep(); else wake(); };
  const set = (next: Props) => {
    const moved = next.projecting !== p.projecting;
    p = next;
    if (p.reduced) {
      sleep(); warm = 0; needle.rest(); turn.jump(ends(p)[0]); tip.jump(ends(p)[1]); paintNeedle(); paintCase();
      if (moved) root.animate([{ opacity: 0 }, { opacity: 1 }], 200);
      return;
    }
    needle.spin(p.spinning); paintCase(); wake();
  };
  document.addEventListener('visibilitychange', seen);
  paintNeedle(); set(start);
  return { set, stop() { sleep(); document.removeEventListener('visibilitychange', seen); } };
}

import { useEffect, useRef } from 'react';
import { DEFS, PEOPLE, STRANGER, type Frame } from './people.ts';
import './art.css';

const COLS = 100, ROWS = 120, DOT = 8;
const FRAMES: Frame[] = ['rest', 'open', 'blink'];
const RAMP = [[44, 15, 7], [104, 38, 12], [176, 70, 16], [232, 112, 26], [255, 158, 62], [255, 210, 140], [255, 243, 214]];
const phosphor = (v: number) => {
  const t = Math.max(0, Math.min(.999, v)) * 6, i = Math.floor(t);
  return `rgb(${RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * (t - i)))})`;
};
const noise = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return n - Math.floor(n); };

const read = (svg: string) => new Promise<Uint8ClampedArray>((done, fail) => {
  const img = new Image();
  img.onerror = fail;
  img.onload = () => {
    const small = document.createElement('canvas');
    small.width = COLS; small.height = ROWS;
    const c = small.getContext('2d', { willReadFrequently: true });
    if (!c) return fail();
    c.drawImage(img, 0, 0, COLS, ROWS);
    done(c.getImageData(0, 0, COLS, ROWS).data);
  };
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${COLS}" height="${ROWS}" viewBox="0 0 200 240">${DEFS}${svg}</svg>`)}`;
});

/** Paints a frame as dots. Given `base`, only the dots that differ from it: a mouth or a pair of eyelids to lay over it.
    `air` is the gap between dots: none when they are too small for the screen to hold apart, which would only make moire. */
function paint(c: CanvasRenderingContext2D, px: Uint8ClampedArray, air: number, base?: Uint8ClampedArray) {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : px[(y * COLS + x) * 4 + 3] / 255);
  c.clearRect(0, 0, COLS * DOT, ROWS * DOT);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const i = (y * COLS + x) * 4, a = at(x, y);
    if (a < .35 || (base && Math.abs(px[i] - base[i]) < 6)) continue;
    const melt = Math.max(0, (y - 99) / (ROWS - 99)), r = noise(x, y); // towards the lamp the body comes loose
    if (r < melt * melt * 1.25) continue;
    const v = px[i] / 255 * (1 - melt * .35) + melt * .3 + ((x + y) % 2 ? .018 : -.018);
    const size = DOT * (1 - air * (1 - .875 * (.66 + v * .34))) * (1 - melt * .45), gap = (DOT - size) / 2;
    const X = x * DOT + gap, Y = y * DOT + gap + melt * melt * (r - .5) * 14;
    const edge = at(x - 2, y) < .35 || at(x + 2, y) < .35;
    c.globalAlpha = edge ? .75 : .3; // the colours of a hologram come apart at the edges
    c.fillStyle = '#3fcfd0'; c.fillRect(X - (edge ? 5 : 2), Y, size, size);
    c.fillStyle = '#ff4d7d'; c.fillRect(X + (edge ? 5 : 2), Y, size, size);
    c.globalAlpha = .92 * (1 - melt) ** 1.5; c.fillStyle = `rgb(${58 + melt * 150} ${20 + melt * 75} ${8 + melt * 24})`; c.fillRect(x * DOT, y * DOT, DOT, DOT); // the dark glass behind the dots, so white paper does not wash them out
    c.globalAlpha = 1; c.fillStyle = phosphor(v); c.fillRect(X, Y, size, size);
  }
  if (base) return;
  for (let k = 0; k < 150; k++) { // loose dots in the beam
    const h = noise(k, 3) ** 1.7, x = 50 + (noise(k, 1) - .5) * (46 + h * 50), y = 119 - h * 34, s = 2 + noise(k, 7) * 3.4;
    c.globalAlpha = .9 - h * .55; c.fillStyle = ['#ff8a2a', '#e8641a', '#c9471a', '#3fcfd0', '#ff9f45'][k % 5]; c.fillRect(x * DOT, y * DOT, s, s);
  }
  c.globalAlpha = 1;
}

/** A traveller projected up from the compass. Drawn once; after that only whole layers move. */
export function TravellerHologram({ personaId, talking, reduced }: { personaId: string; talking: boolean; reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const who = Object.hasOwn(PEOPLE, personaId) ? PEOPLE[personaId] : STRANGER;
  useEffect(() => {
    let off = false;
    Promise.all(FRAMES.map((f) => read(who.draw(f)))).then((px) => {
      const layers = ref.current?.querySelectorAll('canvas'), fine = (ref.current?.clientWidth ?? 300) * devicePixelRatio / COLS;
      const air = Math.max(0, Math.min(1, (fine - 1.7) / 1.1));
      if (!off) layers?.forEach((l, i) => { const c = l.getContext('2d'); if (c) paint(c, px[i], air, i ? px[0] : undefined); });
    }).catch(() => {}); // no canvas, no picture: the label still says who it is
    return () => { off = true; };
  }, [who]);
  return (
    <div className="oa-trav" role="img" aria-label={who.label} data-talking={(talking && !reduced) || undefined} data-still={reduced || undefined}>
      <div className="oa-stage" ref={ref}>
        <div className="oa-beam" />
        <div className="oa-float"><div className="oa-glitch">{FRAMES.map((f) => <canvas key={f} className={`oa-${f}`} width={COLS * DOT} height={ROWS * DOT} />)}</div></div>
        <div className="oa-scan"><i /></div>
      </div>
    </div>
  );
}

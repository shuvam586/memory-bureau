import { useEffect, useRef, type RefObject } from 'react';

// Security printing in two inks, drawn once. Tilting fades one ink into the other, which costs the compositor nothing.
const rosette = (petals: number, inner: number, outer: number, turns: number) => {
  let d = '';
  for (let k = 0; k < turns; k++) {
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * Math.PI * 2, r = (inner + outer) / 2 + ((outer - inner) / 2) * Math.sin(a * petals + (k / turns) * Math.PI * 2);
      d += `${i ? 'L' : 'M'}${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
    }
  }
  return d;
};
const ring = (r: number) => `M${100 - r} 100a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
/** The seal is the Bureau's eye, the one on the back of the compass. */
const ART = {
  guilloche: { size: 720, lines: () => [[rosette(12, 62, 98, 7) + rosette(9, 34, 66, 6) + rosette(6, 10, 38, 5), .5]] as const, fill: '' },
  seal: { size: 240, lines: () => [[rosette(24, 78, 97, 4), 2], [ring(74), 3.5], ['M44 106Q100 48 156 106 100 154 44 106ZM52 78Q100 40 148 78M100 60V46M76 64 68 50M124 64 132 50', 7]] as const, fill: ring(15).replace('100a', '103a') },
};
const INKS = [['#fff1c9', '#ffb02e', '#ff6a3c', '#ff5f8f', '#ffd27a', '#8df0dc', '#fff1c9'], ['#8df0dc', '#4cc3f0', '#b9a2ff', '#ff8a5c', '#fff1c9', '#59d9c9', '#8df0dc']];

export function Foil({ kind, shift }: { kind: keyof typeof ART; shift: RefObject<HTMLCanvasElement | null> }) {
  const base = useRef<HTMLCanvasElement>(null);
  const { size } = ART[kind];
  useEffect(() => {
    const lines = ART[kind].lines().map(([d, w]) => [new Path2D(d), w] as const), solid = new Path2D(ART[kind].fill);
    [base, shift].forEach((ref, i) => {
      const g = ref.current?.getContext('2d');
      if (!g) return;
      const ink = g.createConicGradient(.6, 100, 100);
      INKS[i].forEach((c, k, all) => ink.addColorStop(k / (all.length - 1), c));
      g.setTransform(size / 200, 0, 0, size / 200, 0, 0); g.clearRect(0, 0, 200, 200);
      if (kind === 'seal' && !i) { g.fillStyle = '#1d0b04d9'; g.fill(new Path2D(ring(99))); }
      g.strokeStyle = g.fillStyle = ink; g.lineCap = g.lineJoin = 'round';
      for (const [path, w] of lines) { g.lineWidth = w; g.stroke(path); }
      g.fill(solid);
    });
  }, [kind, shift, size]);
  return <div className={`id-foil id-${kind}`} aria-hidden><canvas ref={base} width={size} height={size} /><canvas ref={shift} width={size} height={size} /></div>;
}

import type { CSSProperties } from 'react';
import { Screw, pol, ticks } from './common.tsx';
import { bustFor } from './busts.tsx';
import './Lens.css';

/** Brass-rimmed frosted lens holding the traveller silhouette. blur 0 (clear) .. 1 (lost). Fills its parent's width. */
export function Lens(p: { personaId: string; blur: number; label: string }) {
  const b = Math.min(1, Math.max(0, p.blur));
  return (
    <div className="bt-lens" role="img" aria-label={p.label} style={{ '--b': b } as CSSProperties}>
      <div className="bt-rim bt-lens-rim" />
      <svg className="bt-lens-marks" viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="97" fill="none" stroke="#4A2C06" strokeWidth=".6" /><circle cx="100" cy="100" r="84.5" fill="none" stroke="#4A2C06" strokeWidth=".8" />
        <path d={ticks(100, 100, 97, 94, 120)} stroke="#4A2C06" strokeWidth=".55" /><path d={ticks(100, 100, 97, 92.5, 24)} stroke="#4A2C06" strokeWidth="1" />
        {[0, 60, 120, 180, 240, 300].map((a, i) => { const [x, y] = pol(100, 100, 89, a + 30); return <Screw key={a} x={x} y={y} r={3.2} turn={i * 37 + 12} />; })}
      </svg>
      <div className="bt-lens-glass">
        <svg className="bt-lens-back" viewBox="0 0 200 200" aria-hidden>
          <g stroke="#7A4A08" fill="none" opacity=".45"><circle cx="100" cy="88" r="58" strokeWidth=".7" /><circle cx="100" cy="88" r="78" strokeWidth=".7" strokeDasharray="2 4" /><path d={ticks(100, 88, 60, 98, 32)} strokeWidth=".6" /></g>
          <path d="M14 40V170" stroke="#4A2C06" strokeWidth="1" /><path d={Array.from({ length: 14 }, (_, i) => `M14 ${40 + i * 10}H${i % 2 ? 19 : 25}`).join('')} stroke="#4A2C06" strokeWidth="1" />
        </svg>
        <svg className="bt-lens-bust" viewBox="0 0 200 200" aria-hidden>{bustFor(p.personaId)}</svg>
        <div className="bt-lens-frost" /><div className="bt-lens-shine" />
      </div>
    </div>
  );
}

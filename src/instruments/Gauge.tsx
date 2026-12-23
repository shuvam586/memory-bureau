import { useId } from 'react';
import { Metal, Screw, arc, pol, sector, star, ticks } from './common.tsx';
import './Gauge.css';

const S = 78; // needle sweep each side of north

/** Anchor Device: semicircular gauge, brass needle. value 0..1. caption sits under it. */
export function Gauge(p: { value: number; label: string; caption?: string; danger?: boolean }) {
  const id = useId();
  const v = Math.min(1, Math.max(0, p.value));
  return (
    <div className="bt-gauge" data-danger={p.danger || undefined} role="meter" aria-label={p.label}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-valuetext={p.caption}>
      <svg className="bt-gauge-face" viewBox="0 0 240 146" aria-hidden>
        <Metal id={id} />
        <path d="M8 124A112 112 0 0 1 232 124V136Q232 142 226 142H14Q8 142 8 136Z" fill={`url(#${id}b)`} stroke="#5E3806" />
        <path d="M18 122A102 102 0 0 1 222 122Z" fill={`url(#${id}d)`} />
        <path d="M21 122A99 99 0 0 1 219 122Z" fill={`url(#${id}p)`} stroke="#5E3806" strokeWidth=".8" />
        <path d={sector(120, 122, 74, 86, -S, -S * 0.5)} fill="#C83E2C" className="bt-gauge-zone" />
        <path d={sector(120, 122, 74, 86, -S * 0.5, -S * 0.1)} fill="#D48817" opacity=".55" />
        <g fill="none" stroke="#3F2503">
          <path d={arc(120, 122, 86, -S, S)} /><path d={arc(120, 122, 74, -S, S)} strokeWidth=".6" />
          <path d={ticks(120, 122, 74, 86, 10, -S, S)} strokeWidth="1.5" /><path d={ticks(120, 122, 80, 86, 50, -S, S)} strokeWidth=".6" />
          <path d={arc(120, 122, 44, -60, 60)} strokeWidth=".5" strokeDasharray="1.5 3" />
        </g>
        {[0, 25, 50, 75, 100].map((n) => { const [x, y] = pol(120, 122, 60, -S + (n / 100) * 2 * S * 0.98); return <text key={n} x={x} y={y + 4} className="bt-gauge-num">{n}</text>; })}
        <path d={star(120, 88, 7, 2.2, 4)} fill="#4C1D95" />
        <g className="bt-gauge-needle" style={{ transform: `rotate(${-S + v * 2 * S}deg)` }}>
          <g className="bt-gauge-tremble">
            <path d="M121.5 126 118 126 121.5 40 125 126Z" fill="#4A2C06" opacity=".22" transform="translate(2 2)" />
            <path d="M120 38 124.5 116 122 138H118L115.5 116Z" fill="#D48817" stroke="#4A2C06" strokeWidth=".8" />
            <path d="M120 38V138H118L115.5 116Z" fill="#FBE3A2" opacity=".75" />
          </g>
        </g>
        <circle cx="120" cy="122" r="11" fill={`url(#${id}b)`} stroke="#4A2C06" /><circle cx="120" cy="122" r="6.5" fill={`url(#${id}d)`} stroke="#4A2C06" strokeWidth=".6" />
        <path d="M116 120.5 124 123.5" stroke="#4A2C06" strokeWidth="1.6" />
        <Screw x={20} y={133} turn={20} /><Screw x={220} y={133} turn={75} />
      </svg>
      {p.caption && <p className="bt-gauge-cap">{p.caption}</p>}
    </div>
  );
}

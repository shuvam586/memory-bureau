import { useId } from 'react';
import { YEAR_MAX, YEAR_MIN } from '../../shared/types.ts';
import { play } from '../lib/sound.ts';
import { Metal, Minus, Plus, Screw, arc, pol, sector, star, ticks, useArcSlider } from './common.tsx';
import './Arc.css';

const S = 96, CX = 200, CY = 192, R = 172;
const at = (y: number) => -S + ((Math.min(YEAR_MAX, Math.max(YEAR_MIN, y)) - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 2 * S;
const DECADES = Array.from({ length: 10 }, (_, i) => 1940 + i * 10);

/** Compass-needle year selector 1940-2035. papers = shaded claimed era. answer = marks the true year after reveal. */
export function EraCompass(p: { value: number; onChange: (y: number) => void; papers?: [number, number]; disabled?: boolean; answer?: number }) {
  const id = useId();
  const s = useArcSlider({
    value: p.value, min: YEAR_MIN, max: YEAR_MAX, step: 1, page: 10, sweep: S, hub: [CX / 400, CY / 238],
    onChange: (y) => { play('tick'); p.onChange(y); }, disabled: p.disabled,
  });
  const inPapers = p.papers && p.value >= p.papers[0] && p.value <= p.papers[1];
  return (
    <div className="bt-arc bt-era" data-disabled={p.disabled || undefined}>
      <div className="bt-arc-face" {...s.props} aria-label="Era guess"
        aria-valuetext={`${p.value}${p.papers ? (inPapers ? ', inside the era on the papers' : ', outside the era on the papers') : ''}`}>
        <svg viewBox="0 0 400 238" aria-hidden>
          <Metal id={id} />
          <defs>
            <pattern id={`${id}h`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#4C1D95" fillOpacity=".16" /><path d="M0 0V6" stroke="#4C1D95" strokeWidth="1.6" strokeOpacity=".55" />
            </pattern>
          </defs>
          <path d={sector(CX, CY, 94, R + 18, -S - 5, S + 5)} fill="#4A2C06" opacity=".28" transform="translate(0 5)" />
          <path d={sector(CX, CY, 94, R + 18, -S - 5, S + 5)} fill={`url(#${id}b)`} stroke="#5E3806" />
          <path d={sector(CX, CY, 99, R + 13, -S - 2.5, S + 2.5)} fill={`url(#${id}p)`} stroke="#5E3806" strokeWidth=".8" />
          {p.papers && <>
            <path d={sector(CX, CY, 99, 160, at(p.papers[0]), at(p.papers[1]))} fill={`url(#${id}h)`} />
            <path d={ticks(CX, CY, 99, 160, 1, at(p.papers[0]), at(p.papers[1]))} stroke="#4C1D95" strokeWidth="1.6" />
          </>}
          <g stroke="#3F2503" fill="none">
            <path d={arc(CX, CY, 160, at(YEAR_MIN), at(YEAR_MAX))} strokeWidth=".8" />
            <path d={ticks(CX, CY, 160, 169, 95, at(YEAR_MIN), at(YEAR_MAX), (i) => i % 5 === 0)} strokeWidth=".7" />
            <path d={ticks(CX, CY, 157, 174, 19, at(YEAR_MIN), at(YEAR_MAX))} strokeWidth="1.2" />
            <path d={ticks(CX, CY, 155, 181, 9, at(1940), at(2030))} strokeWidth="2.2" />
            <path d={arc(CX, CY, 104, -S - 2, S + 2)} strokeWidth=".5" strokeDasharray="1.5 3.5" />
          </g>
          {DECADES.map((d) => { const [x, y] = pol(CX, CY, 134, at(d)); return <text key={d} x={x} y={y + 6} className="bt-arc-num bt-era-num" data-on={Math.floor(p.value / 10) * 10 === d || undefined}>{d}</text>; })}
          {p.answer !== undefined && (() => {
            const [x, y] = pol(CX, CY, 177, at(p.answer));
            return <g className="bt-era-answer"><path d={`M${pol(CX, CY, 104, at(p.answer))}L${x} ${y}`} stroke="#A32D1D" strokeWidth="2.5" strokeDasharray="5 3" /><path d={star(x, y, 15, 5.5, 8)} fill="#C83E2C" stroke="#FEFAEC" strokeWidth="1.5" /></g>;
          })()}
          {/* hub: a small compass rose under the needle */}
          <circle cx={CX} cy={CY + 3} r="43" fill="#4A2C06" opacity=".3" />
          <circle cx={CX} cy={CY} r="42" fill={`url(#${id}d)`} stroke="#5E3806" /><circle cx={CX} cy={CY} r="37" fill={`url(#${id}p)`} stroke="#5E3806" strokeWidth=".8" />
          <path d={ticks(CX, CY, 33, 37, 48)} stroke="#7A4A08" strokeWidth=".7" />
          <path d={star(CX, CY, 31, 8, 8, 22.5)} fill="#C98622" opacity=".6" /><path d={star(CX, CY, 34, 8, 4)} fill="#4C1D95" opacity=".85" />
          <g className="bt-arc-needle" style={{ transform: `rotate(${at(p.value)}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
            <path d="M200 30 208 192 200 225 192 192Z" fill="#4A2C06" opacity=".24" transform="translate(3 4)" />
            <path d="M200 30 208 192H200Z" fill="#A05F0B" stroke="#4A2C06" strokeWidth=".8" /><path d="M200 30 192 192H200Z" fill="#F6CF7C" stroke="#4A2C06" strokeWidth=".8" />
            <path d="M200 225 208 192H200Z" fill="#151C28" /><path d="M200 225 192 192H200Z" fill="#465064" />
            <path d={star(CX, 54, 6.5, 2.2, 4)} fill="#C83E2C" stroke="#4A2C06" strokeWidth=".5" />
          </g>
          <Screw x={CX} y={CY} r={9} turn={at(p.value) + 40} />
        </svg>
      </div>
      <div className="bt-arc-row">
        <button type="button" className="bt-round" aria-label="One year earlier" disabled={p.disabled || p.value <= YEAR_MIN} onClick={() => s.set(p.value - 1)}><Minus /></button>
        <output className="bt-arc-read" aria-hidden>{p.value}</output>
        <button type="button" className="bt-round" aria-label="One year later" disabled={p.disabled || p.value >= YEAR_MAX} onClick={() => s.set(p.value + 1)}><Plus /></button>
      </div>
      {(p.papers || p.answer !== undefined) && (
        <p className="bt-arc-key">
          {p.papers && <span><i className="bt-key-papers" />Papers claim {p.papers[0]} to {p.papers[1]}</span>}
          {p.answer !== undefined && <span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d={star(8, 8, 8, 3, 8)} fill="#C83E2C" /></svg>True year {p.answer}</span>}
        </p>
      )}
    </div>
  );
}

import { useId } from 'react';
import { play } from '../lib/sound.ts';
import { Metal, Minus, Plus, Screw, arc, pol, sector, star, ticks, useArcSlider } from './common.tsx';
import './Arc.css';

const S = 84, CX = 200, CY = 184, R = 150;
const SKY = [[96, 128, 2.4], [128, 82, 1.6], [168, 58, 2.8], [236, 66, 1.8], [282, 98, 2.6], [304, 142, 1.6], [84, 160, 1.4], [150, 108, 1.3], [254, 118, 1.5], [214, 46, 1.2], [118, 146, 1.2], [276, 164, 1.6]];
const words = (pct: number) =>
  pct >= 98 ? 'I would swear to it' : pct >= 88 ? 'Very sure' : pct >= 76 ? 'Quite sure' : pct >= 64 ? 'Fairly sure' : pct > 52 ? 'A hunch' : 'A coin toss';

/** Orbital 50-100% confidence slider. value 0.5..1. */
export function OrbitSlider(p: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  const id = useId();
  const pct = Math.min(100, Math.max(50, Math.round(p.value * 100)));
  const s = useArcSlider({
    value: pct, min: 50, max: 100, step: 1, page: 10, sweep: S, hub: [CX / 400, CY / 210],
    onChange: (v) => { play('tick'); p.onChange(v / 100); }, disabled: p.disabled,
  });
  const heat = (pct - 50) / 50, a = -S + heat * 2 * S;
  return (
    <div className="bt-arc bt-orbit" data-disabled={p.disabled || undefined}>
      <div className="bt-arc-face" {...s.props} aria-label="Confidence" aria-valuetext={`${pct} percent. ${words(pct)}.`}>
        <svg viewBox="0 0 400 210" aria-hidden>
          <Metal id={id} />
          <defs>
            <radialGradient id={`${id}s`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#B79BF0" /><stop offset=".45" stopColor="#6A35BD" /><stop offset="1" stopColor="#270A55" /></radialGradient>
            <radialGradient id={`${id}n`} cx=".5" cy=".9" r=".9"><stop offset="0" stopColor="#43307E" /><stop offset=".55" stopColor="#211C3F" /><stop offset="1" stopColor="#111726" /></radialGradient>
          </defs>
          <path d={sector(CX, CY, 0.1, 177, -96, 96)} fill="#4A2C06" opacity=".28" transform="translate(0 5)" />
          <path d={sector(CX, CY, 0.1, 177, -96, 96)} fill={`url(#${id}b)`} stroke="#5E3806" />
          <path d={sector(CX, CY, 0.1, 171, -93, 93)} fill={`url(#${id}n)`} stroke="#5E3806" />
          <g fill="#FBE3A2">{SKY.map(([x, y, r]) => <path key={x} d={star(x, y, r * 1.7, r * 0.5, 4)} />)}</g>
          <g fill="none" stroke="#F0C263">
            <path d={arc(CX, CY, R, -S, S)} strokeWidth="7" stroke="#5E3806" /><path d={arc(CX, CY, R, -S, S)} strokeWidth="4.5" stroke="#E0A53C" />
            {pct > 50 && <path d={arc(CX, CY, R, -S, a)} strokeWidth="4.5" stroke="#F0654B" />}
            <path d={arc(CX, CY, 128, -S, S)} strokeWidth=".6" strokeDasharray="1.5 4" /><path d={arc(CX, CY, 98, -S, S)} strokeWidth=".5" opacity=".6" />
            <path d={ticks(CX, CY, 158, 164, 50, -S, S)} strokeWidth=".7" /><path d={ticks(CX, CY, 156, 168, 5, -S, S)} strokeWidth="1.8" />
          </g>
          {[60, 70, 80, 90].map((v) => { const [x, y] = pol(CX, CY, 113, -S + ((v - 50) / 50) * 2 * S); return <text key={v} x={x} y={y + 6} className="bt-arc-num bt-arc-num-light">{v}</text>; })}
          {/* certainty: the star it orbits, brighter with conviction */}
          <path d={star(CX, CY, 34 + heat * 24, 15, 16)} fill="#D48817" opacity={0.35 + heat * 0.5} /><path d={star(CX, CY, 28 + heat * 10, 15, 8, 11)} fill="#F0C263" />
          <circle cx={CX} cy={CY} r="17" fill={`url(#${id}b)`} stroke="#5E3806" /><path d={star(CX, CY, 12, 4, 8)} fill="#C83E2C" />
          <g className="bt-arc-needle" style={{ transform: `rotate(${a}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
            <path d={`M${CX} ${CY - 26}V${CY - R + 18}`} stroke="#F0C263" strokeWidth="1.5" />
            <g transform={`translate(${CX} ${CY - R}) rotate(-18)`}>
              <path d="M-29 0A29 8 0 0 1 29 0" fill="none" stroke="#4A2C06" strokeWidth="5.5" /><path d="M-29 0A29 8 0 0 1 29 0" fill="none" stroke="#F0C263" strokeWidth="3.5" />
              <circle r="18" fill={`url(#${id}s)`} stroke="#FBE3A2" strokeWidth="1.5" />
              <path d="M-15-8Q0-3 15-8M-14 10Q0 15 14 10" fill="none" stroke="#D9C6FF" strokeWidth="1.3" opacity=".6" />
              <path d="M-29 0A29 8 0 0 0 29 0" fill="none" stroke="#4A2C06" strokeWidth="5.5" /><path d="M-29 0A29 8 0 0 0 29 0" fill="none" stroke="#FBE3A2" strokeWidth="3.5" />
            </g>
          </g>
        </svg>
      </div>
      <div className="bt-orbit-ends" aria-hidden><span>50% coin toss</span><span>100% I would swear to it</span></div>
      <div className="bt-arc-row">
        <button type="button" className="bt-round" aria-label="Less sure" disabled={p.disabled || pct <= 50} onClick={() => s.set(pct - 1)}><Minus /></button>
        <output className="bt-arc-read" aria-hidden>{pct}%<small>{words(pct)}</small></output>
        <button type="button" className="bt-round" aria-label="More sure" disabled={p.disabled || pct >= 100} onClick={() => s.set(pct + 1)}><Plus /></button>
      </div>
    </div>
  );
}

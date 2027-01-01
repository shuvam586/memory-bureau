import { memo } from 'react';
import { px, py, type Frame } from './geometry.ts';

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (c: number, r: number, deg: number) => `${(c + r * Math.cos(rad(deg))).toFixed(2)} ${(c + r * Math.sin(rad(deg))).toFixed(2)}`;
const star = (r: number, n = 4, w = 0.24, turn = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => pt(0, i % 2 ? r * w : r, (i * 180) / n - 90 + turn)).join('L') + 'Z';

function Ticks({ f }: { f: Frame }) {
  let fine = '', mid = '', long = '';
  for (let d = 0; d < 360; d += f.compact ? 2.5 : 1) {
    const len = d % 10 === 0 ? 9 : d % 5 === 0 ? 6.5 : 4, s = `M${pt(f.c, f.R - 1.5, d)}L${pt(f.c, f.R - 1.5 - len, d)}`;
    if (d % 10 === 0) long += s; else if (d % 5 === 0) mid += s; else fine += s;
  }
  return <g className="at-ticks"><path d={fine} opacity=".45" /><path d={mid} opacity=".75" /><path d={long} strokeWidth="1.3" /></g>;
}

/** Brass astrolabe ring, engraved segments and the plot's neatline. Decoration and reference marks only: no data. */
export const FrameArt = memo(function FrameArt({ f, moon, unlocked }: { f: Frame; moon: boolean; unlocked: boolean }) {
  const { c, R, band, inner, half } = f, l = c - half, side = half * 2, m = px(f, 0) - l;
  const rt = R - band * 0.72; // inscription baseline radius on the top arcs
  const at = f.compact ? 60 : 45, span = 34;
  // Top arcs run clockwise, bottom arcs anticlockwise, so all four read left to right.
  const arcs = {
    nw: `M${pt(c, rt, 180 + at - span)}A${rt} ${rt} 0 0 1 ${pt(c, rt, 180 + at + span)}`,
    ne: `M${pt(c, rt, -at - span)}A${rt} ${rt} 0 0 1 ${pt(c, rt, -at + span)}`,
    sw: `M${pt(c, rt + 9, 180 - at + span)}A${rt + 9} ${rt + 9} 0 0 0 ${pt(c, rt + 9, 180 - at - span)}`,
    se: `M${pt(c, rt + 9, at + span)}A${rt + 9} ${rt + 9} 0 0 0 ${pt(c, rt + 9, at - span)}`,
  };
  const words = unlocked
    ? { nw: 'Doubted the truth', ne: 'Knew it for a story', sw: 'Knew it was true', se: 'Believed the story' }
    : { nw: 'Key withheld', ne: 'pending one trip', sw: 'Enquire at the', se: 'Departures desk' };
  const waves: number[] = [];
  for (let r = half * 1.03; r < inner - 3; r += f.compact ? 6 : 7) waves.push(r);
  // Map-maker's neatline: alternating blocks, one per tenth of the scale.
  const tenth = (f.data * 2) / 10, x0 = c - f.data;
  let blocks = '';
  for (let i = 0; i < 10; i += 2) {
    const a = x0 + i * tenth, o = l - 5, e = l + side + 1.5;
    blocks += `M${a} ${o}h${tenth}v3.5h${-tenth}ZM${a + tenth} ${e}h${tenth}v3.5h${-tenth}ZM${o} ${a + tenth}v${tenth}h3.5v${-tenth}ZM${e} ${a}v${tenth}h3.5v${-tenth}Z`;
  }
  const mid = (inner + half) / 2, gap = inner - half, bandMid = R - 12 - (band - 15) / 2;
  return <svg className={`at-frame${moon ? ' is-moon' : ''}`} aria-hidden width={f.size} height={f.size} viewBox={`0 0 ${f.size} ${f.size}`}>
    <defs>
      <radialGradient id="at-paper" cx=".42" cy=".36" r=".75"><stop offset="0" stopColor="#FCF8EB" /><stop offset=".7" stopColor="#F6EFDB" /><stop offset="1" stopColor="#E9DDBD" /></radialGradient>
      <radialGradient id="at-sky" cx=".5" cy=".5" r=".55"><stop offset="0" stopColor="#2B2C55" /><stop offset=".62" stopColor="#1A2140" /><stop offset="1" stopColor="#10172A" /></radialGradient>
      <linearGradient id="at-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5D68C" /><stop offset=".28" stopColor="#D9A24A" /><stop offset=".5" stopColor="#F3D592" /><stop offset=".74" stopColor="#C98A2E" /><stop offset="1" stopColor="#EBC374" /></linearGradient>
      <clipPath id="at-seg"><path clipRule="evenodd" d={`M${c - inner} ${c}a${inner} ${inner} 0 1 0 ${inner * 2} 0a${inner} ${inner} 0 1 0 ${-inner * 2} 0ZM${l - 6} ${l - 6}h${side + 12}v${side + 12}h${-side - 12}Z`} /></clipPath>
      <pattern id="at-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H6" stroke="#A32D1D" strokeWidth="1" opacity=".22" /></pattern>
      {Object.entries(arcs).map(([k, d]) => <path key={k} id={`at-arc-${k}`} d={d} />)}
    </defs>

    <circle cx={c} cy={c} r={R} fill="url(#at-brass)" stroke="#7A4A08" strokeWidth="1.4" />
    <circle cx={c} cy={c} r={R - 12} fill="#F3E7C6" stroke="#7A4A08" strokeWidth=".8" />
    <g className="at-turn"><Ticks f={f} /></g>
    <circle cx={c} cy={c} r={R - band + 3} fill="none" stroke="#7A4A08" strokeWidth=".8" />
    <circle cx={c} cy={c} r={inner + 2} fill="url(#at-paper)" stroke="url(#at-brass)" strokeWidth="4" />
    <circle cx={c} cy={c} r={inner - 0.5} fill="none" stroke="#7A4A08" strokeWidth=".7" />
    {[0, 90, 180, 270].map((d) => <path key={d} d={star(band * 0.36)} transform={`translate(${pt(c, bandMid, d)})`} fill="#A3195B" stroke="#7A4A08" strokeWidth=".6" />)}
    {!f.compact && [15, 75, 105, 165, 195, 255, 285, 345].map((d) => <path key={d} d={star(4.5, 4, 0.35)} transform={`translate(${pt(c, bandMid, d)})`} fill="#7A4A08" />)}
    <g className="at-inscribe">{Object.entries(words).map(([k, w]) => <text key={k} textAnchor="middle"><textPath href={`#at-arc-${k}`} startOffset="50%">{w}</textPath></text>)}</g>

    <circle className="at-night" cx={c} cy={c} r={inner} fill="url(#at-sky)" />

    <g clipPath="url(#at-seg)" className="at-waves">{waves.map((r, i) => <circle key={i} cx={c} cy={c} r={r} opacity={i % 3 ? 0.35 : 0.7} />)}</g>
    <g className="at-orn" transform={`translate(${c} ${c - mid})`}>
      <circle r={gap * 0.33} /><circle r={gap * 0.27} /><path d={star(gap * 0.42, 4, 0.16)} /><path className="at-orn-b" d={star(gap * 0.26, 4, 0.28, 45)} />
    </g>
    <g className="at-orn" transform={`translate(${c + mid} ${c})`}>
      <circle r={gap * 0.2} />{[-58, -34, 34, 58].map((y, i) => <path key={y} d={star(i % 3 ? 6 : 4, 4, 0.22)} transform={`translate(0 ${y * (f.compact ? 0.7 : 1)})`} />)}
      <path d={star(gap * 0.26, 8, 0.45)} />
    </g>

    <rect className="at-plot" x={l} y={l} width={side} height={side} />
    <path className="at-neat" d={blocks} />
    <rect className="at-neatline" x={l - 5} y={l - 5} width={side + 10} height={side + 10} />
    {/* More than half the scale away from the truth: the same line the "sure, and wrong" number uses. */}
    {unlocked && <g className="at-zones">
      <path d={`M${l} ${py(f, 0.5) + m}L${px(f, 0.5) + m} ${l}H${l}Z`} />
      <path d={`M${l + side} ${py(f, 0.5) - m}L${px(f, 0.5) - m} ${l + side}H${l + side}Z`} />
    </g>}
    <g className="at-grid">{[0, 0.25, 0.5, 0.75, 1].map((v) => <path key={v} d={`M${px(f, v)} ${l}V${l + side}M${l} ${py(f, v)}H${l + side}`} />)}</g>
    <path className="at-diag" d={`M${l} ${l + side}L${l + side} ${l}`} />
    {[[l, l + side, 225], [l + side, l, 45]].map(([x, y, r]) => <path key={r} className="at-tip" transform={`translate(${x} ${y}) rotate(${r})`} d="M0 -9L4 4L0 1.5L-4 4Z" />)}

    <g className="at-axis">
      <text className="at-diag-t" transform={`translate(${px(f, 0.73)} ${py(f, 0.73)}) rotate(-45)`} textAnchor="middle" y="-8">calibrated</text>
      {/* In the plot margin, above and below every possible point. */}
      {unlocked && <>
        <text className="at-zone-t" x={l + 12} y={l + m * 0.45}>The Mandela zone</text>
        <text className="at-zone-t" x={l + side - 12} y={l + side - m * 0.2} textAnchor="end">The Mandela zone</text>
      </>}
      <text x={px(f, 0)} y={c + half + 21} textAnchor="middle">real</text>
      <text x={c} y={c + half + 21} textAnchor="middle">partly true</text>
      <text x={px(f, 1)} y={c + half + 21} textAnchor="middle">fiction</text>
      <text className="at-axis-t" x={c} y={c + half + (f.compact ? 40 : 47)} textAnchor="middle">What the claim really was</text>
      <g transform={`rotate(-90 ${c} ${c})`}>
        <text x={f.compact ? c - half + 2 : px(f, 0)} y={c - half - 11} textAnchor={f.compact ? 'start' : 'middle'}>sure: real</text>
        <text x={c} y={c - half - 11} textAnchor="middle">unsure</text>
        <text x={f.compact ? c + half - 2 : px(f, 1)} y={c - half - 11} textAnchor={f.compact ? 'end' : 'middle'}>sure: fiction</text>
        <text className="at-axis-t" x={c} y={c - half - (f.compact ? 27 : 38)} textAnchor="middle">What the player believed</text>
      </g>
    </g>
  </svg>;
});

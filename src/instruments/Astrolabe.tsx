import { useId } from 'react';
import { Metal, Screw, arc, pol, r2, star, ticks } from './common.tsx';
import './Astrolabe.css';

// The plate is a true stereographic projection, as on a working astrolabe, drawn for the latitude of New Delhi.
const LAT = (28.6 * Math.PI) / 180, OBL = (23.44 * Math.PI) / 180;
const C = 200, RIM = 160, RE = RIM / Math.tan(Math.PI / 4 + OBL / 2);
const almucantars = [0, 10, 20, 30, 40, 50, 60, 70, 80].map((alt) => {
  const a = (alt * Math.PI) / 180, k = Math.sin(LAT) + Math.sin(a);
  return { alt, cy: r2(C - (RE * Math.cos(LAT)) / k), r: r2((RE * Math.cos(a)) / k) };
});
const azimuths = [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map((az) => {
  const a = (az * Math.PI) / 180;
  return { az, cx: r2(C + (RE / Math.cos(LAT)) * Math.tan(a)), cy: r2(C + RE * Math.tan(LAT)), r: r2(RE / Math.cos(LAT) / Math.cos(a)) };
});
const ECL = { cy: r2(C - RE * Math.tan(OBL)), r: r2(RE / Math.cos(OBL)) };
const TROPIC = r2(RE * Math.tan(Math.PI / 4 - OBL / 2));

const flame = (len: number, w: number, bend: number) =>
  `M${-w} 2C${-w * 0.6} ${-len * 0.2} ${-w * 0.4 - bend} ${-len * 0.38} ${-bend * 0.3} ${-len * 0.6}C${bend * 0.2} ${-len * 0.75} ${bend * 0.7} ${-len * 0.85} ${bend * 0.5} ${-len}C${bend * 1.3} ${-len * 0.8} ${bend * 0.8 + w * 0.5} ${-len * 0.66} ${w * 0.6} ${-len * 0.5}C${w - bend * 0.8} ${-len * 0.32} ${w * 0.9} ${-len * 0.15} ${w} 2Z`;
// bearing on the ring, pointing direction, length, bend
const RIM_STARS = [
  [18, 196, 34, 5], [47, 222, 26, -5], [74, 268, 30, 5], [104, 268, 40, -6], [128, 330, 44, 6], [152, 318, 52, -6],
  [208, 40, 52, 6], [232, 18, 44, -6], [257, 92, 40, 6], [286, 98, 30, -5], [313, 140, 26, 5], [342, 168, 34, -5],
];
const ECL_STARS = [
  [28, 215, 30, 5], [70, 236, 34, -5], [112, 300, 36, 5], [150, 345, 32, -5], [208, 14, 34, 5], [250, 72, 36, -5], [292, 118, 32, 5], [335, 150, 30, -5],
];
const DECADES = [1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2030];
const annulus = (cy: number, rOut: number, rIn: number) => [rOut, rIn].map((r) =>
  `M${r2(C - r)} ${cy}a${r} ${r} 0 1 0 ${r2(r * 2)} 0a${r} ${r} 0 1 0 ${r2(-r * 2)} 0Z`).join('');

/** Decorative rotating astrolabe rings. aria-hidden, fills its parent square. Each part is its own layer, so turning it is only a compositor transform. */
export function Astrolabe(p: { spin?: boolean; className?: string }) {
  const id = useId();
  return (
    <div aria-hidden className={`bt-astro ${p.className ?? ''}`} data-spin={p.spin ?? true}>
      <svg className="bt-astro-mater" viewBox="0 0 400 400">
        <Metal id={id} />
        <defs>
          <clipPath id={`${id}h`}><circle cx={C} cy={almucantars[0].cy} r={almucantars[0].r} /></clipPath>
          <clipPath id={`${id}r`}><circle cx={C} cy={C} r={RIM} /></clipPath>
        </defs>
        <circle cx={C} cy={C} r="197" fill="#5E3806" />
        <circle cx={C} cy={C} r="195.6" fill={`url(#${id}b)`} />
        <circle cx={C} cy={C} r="166" fill={`url(#${id}d)`} />
        <circle cx={C} cy={C} r="163" fill={`url(#${id}p)`} stroke="#5E3806" />
        <g fill="none" stroke="#4A2C06">
          <circle cx={C} cy={C} r="192.5" strokeWidth=".6" /><circle cx={C} cy={C} r="183.5" strokeWidth=".6" /><circle cx={C} cy={C} r="169" strokeWidth=".6" />
          <path d={ticks(C, C, 192.5, 188.5, 360, 0, 360, (i) => i % 5 === 0)} strokeWidth=".45" />
          <path d={ticks(C, C, 192.5, 183.5, 72)} strokeWidth=".8" />
        </g>
        {DECADES.map((d, i) => (
          <g key={d} transform={`rotate(${i * 36} 200 200)`}>
            <text x="200" y="28" textAnchor="middle" className="bt-astro-num">{d}</text>
            <path d={star(200, 24, 4.6, 1.5, 4)} transform="rotate(18 200 200)" fill="#4A2C06" />
          </g>
        ))}
        <g fill="none" stroke="#7A4A08" clipPath={`url(#${id}r)`}>
          <circle cx={C} cy={C} r={r2(RE)} strokeWidth=".7" /><circle cx={C} cy={C} r={TROPIC} strokeWidth=".7" />
          <path d="M200 40V360M40 200H360" strokeWidth=".6" />
          {almucantars.map((a) => <circle key={a.alt} cx={C} cy={a.cy} r={a.r} strokeWidth={a.alt === 0 ? 1.4 : a.alt % 20 ? 0.45 : 0.75} />)}
          <g clipPath={`url(#${id}h)`} strokeWidth=".45">{azimuths.map((a) => <circle key={a.az} cx={a.cx} cy={a.cy} r={a.r} />)}</g>
          {/* the hours of the night, below the horizon */}
          <path d={ticks(C, C, TROPIC, RIM, 11, 118, 242)} strokeWidth=".45" strokeDasharray="3 2" />
        </g>
        {[45, 135, 225, 315].map((a) => { const [x, y] = pol(C, C, 176, a); return <Screw key={a} x={x} y={y} r={3.4} turn={a * 1.7} />; })}
      </svg>
      <svg className="bt-astro-rete" viewBox="0 0 400 400">
        <Metal id={`${id}2`} />
        <g fill={`url(#${id}2b)`} stroke="#4A2C06" strokeWidth=".7" strokeLinejoin="round">
          <path d="M196.5 48H203.5V352H196.5Z" />
          <path d="M48 197C70 197 74 206 92 206S112 197 128 197H272C288 197 292 206 308 206S330 197 352 197V203C330 203 326 212 308 212S288 203 272 203H128C112 203 108 212 92 212S70 203 48 203Z" />
          <path d={`${arc(200, 200, 96, 104, 256)}L${pol(200, 200, 90, 256)}A90 90 0 0 0 ${pol(200, 200, 90, 104)}Z`} />
          <path fillRule="evenodd" d={annulus(C, 159.5, 151)} />
          <path fillRule="evenodd" d={annulus(ECL.cy, ECL.r, r2(ECL.r - 12))} />
          {RIM_STARS.map(([a, dir, len, bend]) => { const [x, y] = pol(C, C, 152, a); return <path key={a} transform={`translate(${x} ${y}) rotate(${dir})`} d={flame(len, 3.4, bend)} />; })}
          {ECL_STARS.map(([a, dir, len, bend]) => { const [x, y] = pol(C, ECL.cy, ECL.r - 11, a); return <path key={a} transform={`translate(${x} ${y}) rotate(${dir})`} d={flame(len, 2.9, bend)} />; })}
        </g>
        <g fill="none" stroke="#4A2C06" strokeWidth=".5">
          <circle cx={C} cy={ECL.cy} r={r2(ECL.r - 4)} />
          <path d={ticks(C, ECL.cy, ECL.r, ECL.r - 4, 72)} />
          <path d={ticks(C, ECL.cy, ECL.r, ECL.r - 12, 12)} strokeWidth=".9" />
          <path d={ticks(C, C, 159, 155.5, 120)} />
        </g>
        {Array.from({ length: 12 }, (_, i) => { const [x, y] = pol(C, ECL.cy, ECL.r - 8, i * 30 + 15); return <path key={i} d={star(x, y, 2.9, 1, i % 3 ? 4 : 6)} fill="#4A2C06" />; })}
        {/* enamel studs where the flames begin */}
        {RIM_STARS.map(([a], i) => { const [x, y] = pol(C, C, 155, a); return <circle key={a} cx={x} cy={y} r="2.7" fill={i % 3 === 0 ? '#C83E2C' : '#4C1D95'} stroke="#FCE9B4" strokeWidth=".7" />; })}
      </svg>
      <svg className="bt-astro-rule" viewBox="0 0 400 400">
        <Metal id={`${id}3`} />
        <g stroke="#4A2C06" strokeWidth=".8" strokeLinejoin="round">
          <path fill={`url(#${id}3b)`} d="M200 38 206 58V188L212 200 206 212V342L200 362 194 342V212L188 200 194 188V58Z" />
          <path d={`M200 40V188M200 212V360${[70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170].map((y) => `M200 ${y}H206M200 ${400 - y}H194`).join('')}`} strokeWidth=".6" />
          <circle cx="200" cy="200" r="17" fill={`url(#${id}3d)`} /><circle cx="200" cy="200" r="12.5" fill={`url(#${id}3b)`} />
          <path d={star(200, 200, 11, 3.6, 8)} fill="#4C1D95" stroke="#FCE9B4" strokeWidth=".5" />
          <circle cx="200" cy="200" r="2.8" fill="#FCE9B4" />
        </g>
      </svg>
    </div>
  );
}

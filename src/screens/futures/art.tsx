// Original schematic illustrations of three imagined Atlases. Not data.
import type { ReactNode } from 'react';
import type { FutureId } from './reading.ts';

const rad = (d: number) => (d * Math.PI) / 180;
/** Repeatable wobble, -0.5..0.5. */
const wob = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const ticks = range(72).map((i) => { const a = rad(i * 5), l = i % 6 ? 5 : 10, c = Math.cos(a), s = Math.sin(a); return `M${200 + 190 * c} ${200 + 190 * s}L${200 + (190 - l) * c} ${200 + (190 - l) * s}`; }).join('');
const star = (r: number, w = 0.2) => 'M' + range(8).map((i) => { const a = rad(i * 45 - 90), q = i % 2 ? r * w : r; return `${(q * Math.cos(a)).toFixed(2)} ${(q * Math.sin(a)).toFixed(2)}`; }).join('L') + 'Z';
const mix = (t: number) => { const a = [163, 25, 91], b = [69, 49, 201]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`; };

function Dial({ id, sky, children }: { id: string; sky: [string, string]; children: ReactNode }) {
  return <>
    <defs>
      <linearGradient id={`${id}-br`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5D68C" /><stop offset=".3" stopColor="#D39A3F" /><stop offset=".52" stopColor="#F3D592" /><stop offset=".8" stopColor="#C4852B" /><stop offset="1" stopColor="#EBC374" /></linearGradient>
      <linearGradient id={`${id}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient>
      <clipPath id={`${id}-cl`}><circle cx="200" cy="200" r="168" /></clipPath>
    </defs>
    <circle cx="200" cy="200" r="196" fill={`url(#${id}-br)`} stroke="#7A4A08" strokeWidth="1.5" />
    <circle cx="200" cy="200" r="190" fill="#F3E7C6" stroke="#7A4A08" />
    <path d={ticks} stroke="#7A4A08" strokeWidth="1.2" />
    <circle cx="200" cy="200" r="170" fill={`url(#${id}-sk)`} stroke={`url(#${id}-br)`} strokeWidth="5" />
    <g clipPath={`url(#${id}-cl)`}>{children}</g>
    <circle cx="200" cy="200" r="167.5" fill="none" stroke="#7A4A08" strokeWidth=".8" />
  </>;
}
const Node = ({ x, y, t, r = 7 }: { x: number; y: number; t: number; r?: number }) => (t > 0.6
  ? <path transform={`translate(${x} ${y})`} d={`M0 ${-r * 1.25}L${r * 1.25} 0L0 ${r * 1.25}L${-r * 1.25} 0Z`} fill={mix(t)} stroke="#FBF6E6" strokeWidth="1.6" />
  : <circle cx={x} cy={y} r={r} fill={mix(t)} stroke="#FBF6E6" strokeWidth="1.6" />);

/** A. A lit road up the diagonal. Memories hug it, each with a paper tag saying where it came from. */
function Commons({ id }: { id: string }) {
  const n = 26, at = (t: number) => [92 + t * 214, 314 - t * 226];
  return <Dial id={id} sky={['#FBF0CF', '#EFDDB0']}>
    <g fill="none" stroke="#B9862F" strokeWidth="1" opacity=".4">{range(11).map((i) => <circle key={i} cx="112" cy="112" r={34 + i * 19} />)}</g>
    <path transform="translate(112 112)" d={star(50, 0.42)} fill="#E9A93C" opacity=".6" /><path transform="translate(112 112) rotate(45)" d={star(40, 0.42)} fill="#E9A93C" opacity=".6" /><circle cx="112" cy="112" r="23" fill="#F6D282" stroke="#B9791C" strokeWidth="1.4" />
    <path d="M20 330Q90 262 160 292T300 262T400 240V400H20Z" fill="#C9C08A" /><path d="M20 352Q110 300 190 326T400 286V400H20Z" fill="#A9AB72" /><path d="M30 372Q120 330 210 352T400 330V400H30Z" fill="#7E8C5F" />
    <path d="M54 354L346 46" fill="none" stroke="#7A4A08" strokeWidth="18" opacity=".16" transform="translate(1 4)" />
    <path d="M54 354L346 46" fill="none" stroke="#FBF3DA" strokeWidth="16" strokeLinecap="round" /><path d="M54 354L346 46" fill="none" stroke="#B9862F" strokeWidth="1.4" strokeDasharray="7 5" />
    {[3, 7, 11, 15, 19, 23].map((i, k) => { const [x, y] = at(i / (n - 1)), s = k % 2 ? 1 : -1; return <g key={i} transform={`translate(${x + s * 38} ${y + s * 32})`}>
      <path d={`M${-s * 30} ${-s * 26}Q${-s * 6} ${-s * 24} 0 -10`} fill="none" stroke="#6E4A1C" strokeWidth="1.1" />
      <g transform={`rotate(${s * 9})`}><path d="M-12 -9L-6 -14H6L12 -9V15H-12Z" fill="#FFFBEE" stroke="#7A4A08" strokeWidth="1.1" /><circle cy="-8.5" r="1.9" fill="#7A4A08" /><path d="M-7 0H7M-7 5H7M-7 10H2" stroke="#7A4A08" strokeWidth="1.2" opacity=".7" /></g>
    </g>; })}
    {range(n).map((i) => { const t = i / (n - 1), [x, y] = at(t); return <Node key={i} x={x + wob(i, 1) * 24} y={y + wob(i, 2) * 24} t={t} />; })}
  </Dial>;
}

function Cloud({ x, y, t, k, glow }: { x: number; y: number; t: number; k: number; glow: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse rx="112" ry="78" fill={`url(#${glow})`} />
    <g fill="#F7E6EF">{[[-56, 14, 30], [-24, -10, 38], [18, -16, 42], [54, 8, 32], [8, 20, 40], [-34, 24, 30], [40, 24, 28]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} opacity=".55" />)}</g>
    {range(24).map((i) => { const a = i * 2.4, q = Math.sqrt(i / 24) * 50; return <circle key={i} cx={q * 1.25 * Math.cos(a)} cy={4 + q * 0.62 * Math.sin(a) + wob(i, k) * 4} r="6.4" fill={mix(t)} opacity={0.62 + (i % 3) * 0.12} />; })}
  </g>;
}
/** B. Two comfortable clouds, far from a line that is being smoothed away. */
function SoftEdit({ id }: { id: string }) {
  return <Dial id={id} sky={['#5B3B86', '#E3A6A8']}>
    <defs>
      <radialGradient id={`${id}-gl`}><stop offset="0" stopColor="#FFF1DE" stopOpacity=".95" /><stop offset="1" stopColor="#FFF1DE" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}-fd`} gradientUnits="userSpaceOnUse" x1="60" y1="340" x2="340" y2="60"><stop offset="0" stopColor="#FFE9C7" stopOpacity=".95" /><stop offset=".36" stopColor="#FFE9C7" stopOpacity=".06" /><stop offset=".66" stopColor="#FFE9C7" stopOpacity=".04" /><stop offset="1" stopColor="#FFE9C7" stopOpacity=".9" /></linearGradient>
    </defs>
    {[[96, 262], [160, 58], [236, 60], [346, 190], [62, 206], [222, 128], [330, 170]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} d={star(i % 2 ? 5 : 8, 0.18)} fill="#FFE9C7" opacity=".85" />)}
    <path d="M60 340L340 60" stroke={`url(#${id}-fd)`} strokeWidth="3" strokeDasharray="9 7" />
    <g fill="none" stroke="#FFE4D0" strokeWidth="1.4" opacity=".55">{range(8).map((i) => { const y = 306 + i * 13; return <path key={i} d={`M20 ${y}Q70 ${y - 20} 120 ${y}T220 ${y}T320 ${y}T420 ${y}`} />; })}</g>
    <Cloud x={122} y={146} t={0.05} k={3} glow={`${id}-gl`} /><Cloud x={266} y={278} t={0.95} k={4} glow={`${id}-gl`} />
    <g transform="translate(284 116)">
      <circle r="37" fill="#FFF4DC" stroke="#E8BE85" strokeWidth="1.5" /><circle cx="-14" cy="8" r="5" fill="#F0A9A0" opacity=".6" /><circle cx="14" cy="8" r="5" fill="#F0A9A0" opacity=".6" />
      <path d="M-19 -3Q-13 3 -7 -3M7 -3Q13 3 19 -3M-9 12Q0 20 9 12" fill="none" stroke="#5B3B86" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  </Dial>;
}

function Compass({ x, y, turn, c }: { x: number; y: number; turn: number; c: string }) {
  return <g transform={`translate(${x} ${y}) rotate(${turn})`}><circle r="25" fill="#FBF3DA" fillOpacity=".75" stroke={c} strokeWidth="1.3" /><circle r="20" fill="none" stroke={c} strokeWidth=".7" /><path d={star(23)} fill={c} opacity=".35" /><path d="M0 -33L5 0H-5Z" fill={c} /><path d="M0 24L4 0H-4Z" fill="none" stroke={c} strokeWidth="1.2" /></g>;
}
const Camp = ({ x, y, k, t }: { x: number; y: number; k: number; t: number }) => <>{range(21).map((i) => { const u = i / 20 - 0.5; return <Node key={i} x={x + u * 72 + wob(i, k) * 24} y={y - u * 72 + wob(i, k + 5) * 24} t={t + u * 0.5} r={6.4} />; })}</>;
/** C. One map torn in two. Each half is tidy, and each has its own north. */
function TwoPasts({ id }: { id: string }) {
  const crack = 'M214 10L196 66L222 112L188 166L214 214L180 262L206 312L184 392', left = 'translate(-9 5)', right = 'translate(9 -5)';
  return <Dial id={id} sky={['#1B2440', '#101728']}>
    <defs><clipPath id={`${id}-lh`}><path d={`${crack}L0 400V0Z`} transform={left} /></clipPath><clipPath id={`${id}-rh`}><path d={`${crack}L400 400V0Z`} transform={right} /></clipPath></defs>
    <path d={`${crack}L0 400V0Z`} fill="#F4DCC9" transform={left} /><path d={`${crack}L400 400V0Z`} fill="#D5DAEE" transform={right} />
    <g fill="none" strokeWidth="1" opacity=".45">
      <g stroke="#A3195B" clipPath={`url(#${id}-lh)`}>{range(9).map((i) => <ellipse key={i} cx="108" cy="232" rx={26 + i * 17} ry={20 + i * 15} transform="rotate(-20 108 232)" />)}</g>
      <g stroke="#4531C9" clipPath={`url(#${id}-rh)`}>{range(9).map((i) => <ellipse key={i} cx="292" cy="172" rx={26 + i * 17} ry={20 + i * 15} transform="rotate(24 292 172)" />)}</g>
    </g>
    <path d={crack} transform={left} fill="none" stroke="#A3195B" strokeWidth="1.6" /><path d={crack} transform={right} fill="none" stroke="#4531C9" strokeWidth="1.6" />
    <path d="M66 274L150 190M250 214L334 130" stroke="#7A4A08" strokeWidth="1.6" strokeDasharray="7 5" />
    <Camp x={108} y={232} k={1} t={0.25} /><Camp x={292} y={172} k={2} t={0.75} />
    <Compass x={122} y={106} turn={-28} c="#A3195B" /><Compass x={284} y={296} turn={38} c="#4531C9" />
  </Dial>;
}

const ART = { A: Commons, B: SoftEdit, C: TwoPasts };
const ALT: Record<FutureId, string> = {
  A: 'Illustration: a sunlit map where memories follow a road along the diagonal, each with a paper tag.',
  B: 'Illustration: a sleepy moon over two soft clouds of memories, far from a diagonal line that is fading away.',
  C: 'Illustration: a map torn in two, each half with its own tidy group of memories and its own compass pointing a different way.',
};
export function FutureArt({ which, small = false }: { which: FutureId; small?: boolean }) {
  const A = ART[which];
  return <svg className="fu-art" viewBox="0 0 400 400" {...(small ? { 'aria-hidden': true } : { role: 'img', 'aria-label': ALT[which] })}><A id={`fu-${which}${small ? 's' : ''}`} /></svg>;
}

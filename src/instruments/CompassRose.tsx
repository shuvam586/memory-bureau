import { useId } from 'react';
import { Metal, pol, ticks } from './common.tsx';

const ray = (a: number, len: number, w: number, base: number, side: 1 | -1) =>
  `M50 50L${pol(50, 50, base, a + w * side)}L${pol(50, 50, len, a)}Z`;

/** Faceted wind rose. Decorative. */
export function CompassRose(p: { size?: number; className?: string }) {
  const id = useId();
  const points = (from: number, step: number, len: number, w: number, base: number, dark: string, light: string) =>
    Array.from({ length: 360 / step }, (_, i) => from + i * step).map((a) => (
      <g key={`${a}-${len}`}><path d={ray(a, len, w, base, 1)} fill={dark} /><path d={ray(a, len, w, base, -1)} fill={light} /></g>
    ));
  return (
    <svg aria-hidden className={p.className} width={p.size ?? 80} height={p.size ?? 80} viewBox="0 0 100 100">
      <Metal id={id} />
      <circle cx="50" cy="50" r="37" fill="#F8F3E3" fillOpacity=".6" stroke="#7A4A08" strokeWidth=".7" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#7A4A08" strokeWidth=".4" />
      <path d={ticks(50, 50, 33, 37, 72)} stroke="#7A4A08" strokeWidth=".5" />
      <g stroke="#4A2C06" strokeWidth=".35" strokeLinejoin="round">
        {points(22.5, 45, 27, 22, 9, '#7A4A08', '#F8F3E3')}
        {points(45, 90, 36, 24, 12, '#4C1D95', '#EFE6FF')}
        {points(0, 90, 46, 26, 14, '#151C28', `url(#${id}b)`)}
      </g>
      <path d="M50 0C52 3 55 4 54 7 53 9 51 8 50 6 49 8 47 9 46 7 45 4 48 3 50 0Z" fill="#C83E2C" />
      <circle cx="50" cy="50" r="4.6" fill={`url(#${id}b)`} stroke="#4A2C06" strokeWidth=".6" /><circle cx="50" cy="50" r="1.5" fill="#4A2C06" />
    </svg>
  );
}

import type { CSSProperties } from 'react';
import type { Feeling } from '../../../shared/types.ts';
import { memColour, type Shape } from './geometry.ts';

/** Outline of a memory mark centred on 0,0. Diamonds are drawn larger so both shapes weigh the same. */
export const outline = (s: Shape, r: number) => {
  const d = r * 1.28;
  return s === 'fiction' ? `M0 ${-d}L${d} 0L0 ${d}L${-d} 0Z` : `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;
};
const halfOf = (r: number) => `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}Z`;

export function Mark({ shape, r, demo }: { shape: Shape; r: number; demo: boolean }) {
  const half = shape === 'partial';
  return <>
    <path className="at-ring" d={outline(shape, r + 1.6)} />
    <path className={`at-mark${demo ? ' at-mark--demo' : ''}${half ? ' at-mark--half' : ''}`} d={outline(shape, demo || half ? r - 0.5 : r)} />
    {half && <path className={`at-half${demo ? ' at-half--demo' : ''}`} d={halfOf(r - 0.5)} />}
  </>;
}
export const markVars = (score: number) => ({ '--m': memColour(score), '--mn': memColour(score, true) }) as CSSProperties;

/** Key swatch. */
export function Glyph({ score, shape, demo = false, feeling, size = 26 }: { score: number; shape: Shape; demo?: boolean; feeling?: Feeling; size?: number }) {
  return <svg className="at-glyph" aria-hidden width={size} height={size} viewBox="-13 -13 26 26" style={markVars(score)}>
    {feeling && <circle r="12.5" fill={`var(--feel-${feeling})`} opacity=".5" />}
    <Mark shape={shape} r={7} demo={demo} />
  </svg>;
}

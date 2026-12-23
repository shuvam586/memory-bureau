import type { CSSProperties, ReactNode } from 'react';
import './Stamp.css';

/** Rubber-stamp mark, slightly rotated, uneven ink. animate = slams down once. */
export function Stamp(p: { children: ReactNode; tone?: 'violet' | 'vermilion' | 'ink'; rotate?: number; animate?: boolean; className?: string }) {
  return <span className={`bt-stamp ${p.className ?? ''}`} data-tone={p.tone ?? 'violet'} data-animate={p.animate || undefined}
    style={{ '--turn': `${p.rotate ?? -4}deg` } as CSSProperties}><span>{p.children}</span></span>;
}

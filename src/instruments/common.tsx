import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import './common.css';

/** Angles are degrees clockwise from north, as on a compass. */
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const pol = (cx: number, cy: number, r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [r2(cx + r * Math.sin(a)), r2(cy - r * Math.cos(a))];
};
/** Many tick marks as one path, so a dense scale costs one node. */
export function ticks(cx: number, cy: number, from: number, to: number, count: number, a0 = 0, a1 = 360, skip?: (i: number) => boolean) {
  const full = Math.abs(a1 - a0) === 360;
  let d = '';
  for (let i = 0; i < count + (full ? 0 : 1); i++) {
    if (skip?.(i)) continue;
    const a = a0 + ((a1 - a0) * i) / count;
    d += `M${pol(cx, cy, from, a)}L${pol(cx, cy, to, a)}`;
  }
  return d;
}
export function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  return `M${pol(cx, cy, r, a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pol(cx, cy, r, a1)}`;
}
export function sector(cx: number, cy: number, rIn: number, rOut: number, a0: number, a1: number) {
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${pol(cx, cy, rOut, a0)}A${rOut} ${rOut} 0 ${big} 1 ${pol(cx, cy, rOut, a1)}L${pol(cx, cy, rIn, a1)}A${rIn} ${rIn} 0 ${big} 0 ${pol(cx, cy, rIn, a0)}Z`;
}
/** Pointed star path. */
export function star(cx: number, cy: number, rOut: number, rIn: number, points: number, turn = 0) {
  let d = '';
  for (let i = 0; i < points * 2; i++) d += `${i ? 'L' : 'M'}${pol(cx, cy, i % 2 ? rIn : rOut, turn + (i * 180) / points)}`;
  return `${d}Z`;
}

/** Brass and paper gradients for one instrument. Ids: `${id}b` sheen, `${id}d` dark sheen, `${id}p` dial paper. */
export function Metal({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FCE9B4" /><stop offset=".22" stopColor="#E9B24C" /><stop offset=".48" stopColor="#C27C18" />
        <stop offset=".62" stopColor="#F2C86C" /><stop offset=".8" stopColor="#C98622" /><stop offset="1" stopColor="#855009" />
      </linearGradient>
      <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8A530B" /><stop offset=".5" stopColor="#D79A34" /><stop offset="1" stopColor="#FBE3A2" />
      </linearGradient>
      <radialGradient id={`${id}p`} cx=".42" cy=".36" r=".75">
        <stop offset="0" stopColor="#FEFAEC" /><stop offset=".7" stopColor="#F4EBD0" /><stop offset="1" stopColor="#DCC893" />
      </radialGradient>
    </defs>
  );
}

/** Slotted screw head, r is its radius. */
export const Screw = ({ x, y, r = 3.4, turn = 30 }: { x: number; y: number; r?: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r={r} fill="#E5B355" stroke="#5E3806" strokeWidth={r * 0.2} />
    <path d={`M${-r * 0.75} 0H${r * 0.75}`} stroke="#5E3806" strokeWidth={r * 0.36} />
    <path d={`M${-r * 0.75} ${r * 0.26}H${r * 0.75}`} stroke="#FFF2C9" strokeWidth={r * 0.12} />
  </g>
);

/**
 * Pointer and keyboard behaviour for a slider bent along an arc around a hub.
 * hub is a fraction of the element's box; the arc spans -sweep..+sweep degrees about north.
 */
export function useArcSlider(o: {
  value: number; min: number; max: number; step: number; page: number; sweep: number;
  hub: [number, number]; onChange: (v: number) => void; disabled?: boolean;
}) {
  const live = useRef(false);
  const set = (v: number) => {
    const next = Math.min(o.max, Math.max(o.min, Math.round(v / o.step) * o.step));
    if (next !== o.value) o.onChange(next);
  };
  const aim = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (b.left + b.width * o.hub[0]);
    const dy = b.top + b.height * o.hub[1] - e.clientY;
    if (Math.hypot(dx, dy) < b.width * 0.05) return; // too close to the hub to mean anything
    const a = Math.min(o.sweep, Math.max(-o.sweep, (Math.atan2(dx, dy) * 180) / Math.PI));
    set(o.min + ((a + o.sweep) / (2 * o.sweep)) * (o.max - o.min));
  };
  const stop = () => { live.current = false; };
  return {
    set,
    props: {
      role: 'slider' as const, tabIndex: o.disabled ? -1 : 0,
      'aria-valuemin': o.min, 'aria-valuemax': o.max, 'aria-valuenow': o.value, 'aria-disabled': o.disabled || undefined,
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (o.disabled || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus({ preventScroll: true });
        live.current = true; aim(e);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => { if (live.current && !o.disabled) aim(e); },
      onPointerUp: stop, onPointerCancel: stop, onLostPointerCapture: stop,
      onKeyDown: (e: KeyboardEvent) => {
        if (o.disabled || e.ctrlKey || e.metaKey || e.altKey) return;
        const to = ({
          ArrowRight: o.value + o.step, ArrowUp: o.value + o.step, ArrowLeft: o.value - o.step, ArrowDown: o.value - o.step,
          PageUp: o.value + o.page, PageDown: o.value - o.page, Home: o.min, End: o.max,
        } as Record<string, number>)[e.key];
        if (to === undefined) return;
        e.preventDefault(); set(to);
      },
    },
  };
}

export const Minus = () => <svg viewBox="0 0 18 18" aria-hidden><path d="M1.5 9 9 7.2 16.5 9 9 10.8z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" /></svg>;
export const Plus = () => <svg viewBox="0 0 18 18" aria-hidden><path d="M9 1.5 10.8 7.2 16.5 9 10.8 10.8 9 16.5 7.2 10.8 1.5 9 7.2 7.2z" fill="currentColor" stroke="currentColor" /></svg>;

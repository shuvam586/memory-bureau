import { useId, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { CATEGORY_LABEL, type Category } from '../../shared/types.ts';
import { play } from '../lib/sound.ts';
import { Button } from './Button.tsx';
import { Metal, Screw, pol, star, ticks } from './common.tsx';
import { CategoryIcon } from './icons.tsx';
import './CategoryDial.css';

const TEETH = 36;
const gear = (() => {
  let d = '';
  const s = 360 / TEETH;
  for (let i = 0; i < TEETH; i++) {
    const a = i * s;
    d += `${i ? 'L' : 'M'}${pol(100, 100, 91, a - s * 0.3)}L${pol(100, 100, 98.5, a - s * 0.16)}A98.5 98.5 0 0 1 ${pol(100, 100, 98.5, a + s * 0.16)}L${pol(100, 100, 91, a + s * 0.3)}A91 91 0 0 1 ${pol(100, 100, 91, a + s * 0.7)}`;
  }
  return `${d}Z`;
})();
const TINT: Record<Category, string> = { everyday: '#A32D1D', technology: '#1E5B63', events: '#4C1D95', culture: '#7A4A08' };

/** Circular brass dial that turns through a category's questions. Arrow keys turn it, Enter asks. */
export function CategoryDial(p: {
  category: Category; questions: { id: string; text: string; asked: boolean }[];
  index: number; onIndex: (i: number) => void; onAsk: (id: string) => void; disabled?: boolean;
}) {
  const id = useId();
  const n = p.questions.length, q = p.questions[p.index];
  const step = 360 / Math.max(1, n);
  // Keep the gear turning the short way round when the index wraps.
  const turn = useRef(-p.index * step);
  const want = -p.index * step;
  turn.current = want + 360 * Math.round((turn.current - want) / 360);

  const by = (d: number) => { if (n > 1 && !p.disabled) { play('ratchet'); p.onIndex((p.index + d + n) % n); } };
  const ask = () => { if (q && !q.asked && !p.disabled) p.onAsk(q.id); };
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') by(1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') by(-1);
    else if (e.key === 'Home') by(-p.index);
    else if (e.key === 'End') by(n - 1 - p.index);
    else if (e.key === 'Enter') { if (!e.repeat) ask(); }
    else return;
    e.preventDefault();
  };
  // Drag turns the gear a detent at a time; a plain tap turns toward the side tapped.
  const drag = useRef<{ a: number; moved: boolean } | null>(null);
  const angle = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) * 180) / Math.PI;
  };
  const label = CATEGORY_LABEL[p.category];
  return (
    <div className="bt-dial" data-disabled={p.disabled || undefined} role="group" aria-label={`${label} questions`} style={{ color: TINT[p.category] }}>
      <div className="bt-dial-wheel" role="slider" tabIndex={p.disabled ? -1 : 0} aria-label={`${label} dial. Enter asks.`}
        aria-valuemin={1} aria-valuemax={Math.max(1, n)} aria-valuenow={n ? p.index + 1 : 1}
        aria-valuetext={q ? `${q.text}${q.asked ? ' Already asked.' : ''}` : 'No questions'} aria-disabled={p.disabled || undefined} onKeyDown={keys}
        onPointerDown={(e) => { if (p.disabled || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { a: angle(e), moved: false }; }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const a = angle(e), d = ((a - drag.current.a + 540) % 360) - 180;
          if (Math.abs(d) > Math.max(14, step * 0.6)) { by(d > 0 ? -1 : 1); drag.current = { a, moved: true }; }
        }}
        onPointerUp={(e) => {
          const d = drag.current, b = e.currentTarget.getBoundingClientRect();
          drag.current = null;
          if (d && !d.moved) by(e.clientX > b.left + b.width / 2 ? 1 : -1);
        }}
        onPointerCancel={() => { drag.current = null; }}>
        <svg viewBox="0 0 200 200" aria-hidden>
          <Metal id={id} />
          <g className="bt-dial-gear" style={{ transform: `rotate(${turn.current}deg)` }}>
          <path d={gear} fill={`url(#${id}b)`} stroke="#4A2C06" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="100" cy="100" r="87" fill="none" stroke="#4A2C06" strokeWidth=".7" opacity=".7" />
          <circle cx="100" cy="100" r="62" fill={`url(#${id}d)`} stroke="#4A2C06" strokeWidth=".8" />
          <path d={ticks(100, 100, 64, 68, 90)} stroke="#4A2C06" strokeWidth=".6" />
          {p.questions.map((x, i) => {
            const [cx, cy] = pol(100, 100, 77.5, i * step);
            return (
              <g key={x.id}>
                <circle cx={cx} cy={cy} r={n > 16 ? 4.2 : 5.8} fill={x.asked ? '#4C1D95' : '#FBF5E1'} stroke="#4A2C06" strokeWidth="1.3" />
                {x.asked && <path d={star(cx, cy, 4, 1.3, 4)} fill="#FBF5E1" />}
              </g>
            );
          })}
          </g>
        </svg>
        <svg className="bt-dial-plate" viewBox="0 0 200 200" aria-hidden>
          <Metal id={`${id}2`} />
          <circle cx="100" cy="100" r="58" fill={`url(#${id}2p)`} stroke="#4A2C06" />
          <circle cx="100" cy="100" r="53.5" fill="none" stroke="currentColor" strokeWidth=".9" /><circle cx="100" cy="100" r="51" fill="none" stroke="currentColor" strokeWidth=".4" />
          <path d={ticks(100, 100, 53.5, 57, 60)} stroke="currentColor" strokeWidth=".5" opacity=".7" />
          {[60, 120, 240, 300].map((a) => { const [x, y] = pol(100, 100, 45.5, a); return <path key={a} d={star(x, y, 3.4, 1, 4)} fill="currentColor" opacity=".55" />; })}
          <svg x="66" y="69" width="68" height="68"><CategoryIcon category={p.category} /></svg>
          {/* the needle stays put; the wheel comes to it */}
          <path d="M100 -1 108 32 100 50 92 32Z" fill="#4A2C06" opacity=".3" transform="translate(2 3)" />
          <path d="M100 -1 108 32 100 50 92 32Z" fill="#C83E2C" stroke="#4A2C06" strokeLinejoin="round" /><path d="M100 0V49L92.5 32Z" fill="#F08C74" />
          <Screw x={100} y={33} r={3.6} turn={35} />
        </svg>
      </div>
      <div className="bt-dial-side">
        <b className="bt-dial-name">{label}</b>
        <p className="bt-dial-q" data-asked={q?.asked || undefined}>{q?.text ?? 'No questions on file.'}</p>
        <div className="bt-dial-ctl">
          <button type="button" className="bt-round" aria-label={`Previous ${label} question`} disabled={p.disabled || n < 2} onClick={() => by(-1)}><svg viewBox="0 0 18 18" aria-hidden><path d="M12.5 2 5 9l7.5 7-2.5-7z" fill="currentColor" /></svg></button>
          <Button className="bt-dial-ask" disabled={p.disabled || !q || q.asked} onClick={ask}>{q?.asked ? 'Asked' : 'Ask'}</Button>
          <button type="button" className="bt-round" aria-label={`Next ${label} question`} disabled={p.disabled || n < 2} onClick={() => by(1)}><svg viewBox="0 0 18 18" aria-hidden><path d="M5.5 2 13 9l-7.5 7L8 9z" fill="currentColor" /></svg></button>
        </div>
      </div>
    </div>
  );
}

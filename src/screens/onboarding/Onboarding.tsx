import { useCallback, useEffect, useRef, useState } from 'react';
import { go } from '../../lib/router.ts';
import { useSettings } from '../../lib/settings.ts';
import { play } from '../../lib/sound.ts';
import { Compass } from './compass/Compass.tsx';
import { ModePicker } from './compass/ModePicker.tsx';
import { IdCard } from './idcard/IdCard.tsx';
import { Menu } from './Menu.tsx';
import { LOADER_MS, MotionField } from './motion/MotionField.tsx';
import { bureauDate, step, type Mode, type Stage } from './stages.ts';
import './onboarding.css';

const CARD_AT = 1250; // the loader's first poster is standing still
const HANDOVER_MS = 1300; // the loader's shapes gather into the compass
const SETTLE_MS = 750; // one gesture moves one stage, however long the trackpad coasts
let seen = false; // coming back to the front desk in the same visit skips the loader

export default function Onboarding() {
  const { reducedMotion } = useSettings();
  const [stage, setStage] = useState<Stage>(() => (seen ? 'identity' : 'motion'));
  const [loader, setLoader] = useState<'playing' | 'leaving' | 'gone'>(seen ? 'gone' : 'playing');
  const [running, setRunning] = useState(false); // the loader is on screen and moving
  const [cardReady, setCardReady] = useState(seen);
  const [mode, setMode] = useState<Mode>('officer');
  const [today] = useState(() => bureauDate(new Date()));
  const root = useRef<HTMLDivElement>(null);
  const movedAt = useRef(0);
  const first = useRef(true);

  const move = useCallback((dir: 1 | -1) => {
    const now = performance.now();
    if (now - movedAt.current < SETTLE_MS || document.querySelector('#ob-sheet:popover-open')) return;
    setStage((s) => { const next = step(s, dir); if (next !== s) movedAt.current = now; return next; });
  }, []);

  useEffect(() => {
    if (stage !== 'motion') { seen = true; setCardReady(true); return; }
    if (!running) return;
    const early = setTimeout(() => setCardReady(true), CARD_AT);
    const t = setTimeout(() => setStage('welcome'), reducedMotion ? 1500 : LOADER_MS);
    return () => { clearTimeout(t); clearTimeout(early); };
  }, [stage, running, reducedMotion]);
  useEffect(() => {
    if (stage === 'motion' || loader === 'gone') return;
    setLoader('leaving');
    const t = setTimeout(() => setLoader('gone'), reducedMotion ? 200 : HANDOVER_MS);
    return () => clearTimeout(t);
  }, [stage, loader === 'gone', reducedMotion]);

  // Keyboard and screen reader users arrive at the new line of text.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (stage !== 'motion' && stage !== 'card') root.current?.querySelector<HTMLElement>('[data-live] h1')?.focus({ preventScroll: true });
  }, [stage]);

  useEffect(() => {
    let y0: number | null = null, x0 = 0, quiet = 0, coasting = false;
    const inScroller = (e: Event) => { // a short screen may need to scroll the card itself
      const box = (e.target as Element).closest?.('.ob-card');
      return !!(e.target as Element).closest?.('[popover]') || !!box && box.scrollHeight > box.clientHeight + 1;
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || inScroller(e) || Math.abs(e.deltaY) < 4) return;
      clearTimeout(quiet); quiet = window.setTimeout(() => { coasting = false; }, 140);
      if (coasting) return;
      coasting = true; move(e.deltaY > 0 ? 1 : -1);
    };
    const down = (e: TouchEvent) => { y0 = e.touches.length === 1 && !inScroller(e) ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; };
    const up = (e: TouchEvent) => {
      if (y0 === null) return;
      const dy = y0 - e.changedTouches[0].clientY, dx = x0 - e.changedTouches[0].clientX;
      y0 = null;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) move(dy > 0 ? 1 : -1);
    };
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('[popover]')) return;
      if (['ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); move(1); }
      if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); move(-1); }
    };
    addEventListener('wheel', wheel, { passive: true }); addEventListener('keydown', key);
    addEventListener('touchstart', down, { passive: true }); addEventListener('touchend', up);
    return () => {
      clearTimeout(quiet);
      removeEventListener('wheel', wheel); removeEventListener('keydown', key);
      removeEventListener('touchstart', down); removeEventListener('touchend', up);
    };
  }, [move]);

  const pick = (m: Mode) => { setMode(m); setStage('card'); play('stamp'); };
  // Only the line on show is the page's heading.
  const H = (s: Stage) => (stage === s ? 'h1' : 'p');
  const Welcome = H('welcome'), Today = H('date'), Identity = H('identity');
  const line = (s: Stage) => ({ className: `ob-line ob-line-${s}`, 'data-live': stage === s || undefined, inert: stage !== s });

  return (
    <div className="ob" ref={root} data-stage={stage}>
      {stage === 'motion' && <h1 className="visually-hidden">Bureau of Temporal Immigration: 2035</h1>}
      <div className="ob-compass">
        <Compass spinning={stage === 'motion' || stage === 'welcome'} flipped={stage === 'identity' || stage === 'card'} projecting={stage === 'card'} reduced={reducedMotion} />
      </div>
      <div {...line('welcome')}><Welcome tabIndex={-1}>welcome to the bureau</Welcome></div>
      <div {...line('date')}><Today tabIndex={-1}>it is <time dateTime={today.iso}>{today.text}</time></Today></div>
      <div {...line('identity')}><Identity tabIndex={-1}>please confirm your identity</Identity></div>
      <div className="ob-modes" inert={stage !== 'identity'}><ModePicker shown={stage === 'identity'} onPick={pick} /></div>
      {(stage === 'welcome' || stage === 'date') && (
        <button type="button" className="ob-next" onClick={() => move(1)}>
          <span className="visually-hidden">Continue</span>
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
        </button>
      )}
      {/* Mounted behind the loader, so its first paint stalls neither the flip nor the entrance. */}
      {cardReady && <div className="ob-card" data-open={stage === 'card' || undefined} inert={stage !== 'card'}>
        <IdCard mode={mode} open={stage === 'card'} issued={today.text} reduced={reducedMotion} onEnter={() => go(mode)} onBack={() => setStage('identity')} />
      </div>}
      {stage === 'identity' && <Menu />}
      {loader !== 'gone' && <div className="ob-motion" onClick={() => setStage('welcome')}><MotionField leaving={loader === 'leaving'} reduced={reducedMotion} onStart={() => setRunning(true)} /></div>}
      {(stage === 'motion' || stage === 'welcome' || stage === 'date') && <button type="button" className="ob-skip" onClick={() => setStage('identity')}>Skip intro</button>}
    </div>
  );
}

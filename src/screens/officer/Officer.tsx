import { useEffect, useRef, useState } from 'react';
import { Button, Stamp } from '../../instruments/index.tsx';
import { useSettings } from '../../lib/settings.ts';
import { desk, inProgress, useDesk } from './desk.ts';
import { Briefing } from './Briefing.tsx';
import { CaseFile } from './CaseFile.tsx';
import { Interview } from './Interview.tsx';
import { Verdict } from './Verdict.tsx';
import { Reveal } from './Reveal.tsx';
import './officer.css';
import './interview.css';
import './verdict.css';
import './reveal.css';

const STEPS = [['briefing', 'Briefing'], ['casefile', 'Case file'], ['interview', 'Interview'], ['verdict', 'Verdict'], ['reveal', 'Reveal']] as const;

export default function Officer() {
  const v = useDesk();
  const { extendedTime } = useSettings();
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(v.phase);
  // A pending departure: a hash to go to, or 'abandon' to clear the case and start again.
  const [leaving, setLeaving] = useState<string | null>(null);
  const busyRound = inProgress(v);

  useEffect(() => {
    desk.onScreen = true;
    void desk.loadQuestions();
    return () => { desk.onScreen = false; };
  }, []);

  // New phase: go to its heading, so keyboard and screen reader users arrive where the eye does.
  useEffect(() => {
    if (shown.current === v.phase) return;
    shown.current = v.phase;
    setLeaving(null);
    scrollTo({ top: 0, behavior: 'instant' });
    root.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [v.phase]);

  // Links out of a live round ask first. The round itself survives a visit elsewhere: the desk holds it.
  useEffect(() => {
    if (!busyRound) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.('a[href^="#/"]');
      const href = a?.getAttribute('href');
      if (!href || href.startsWith('#/officer')) return;
      e.preventDefault(); e.stopPropagation();
      setLeaving(href);
    };
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener('click', onClick, true);
    addEventListener('beforeunload', onUnload);
    return () => { document.removeEventListener('click', onClick, true); removeEventListener('beforeunload', onUnload); };
  }, [busyRound]);

  const at = STEPS.findIndex(([p]) => p === v.phase);
  return (
    <div className="of-root" ref={root} data-phase={v.phase}>
      <ol className="of-steps" aria-label="Stages of a case">
        {STEPS.map(([p, label], i) => (
          <li key={p} aria-current={i === at ? 'step' : undefined} data-done={i < at || undefined}><span>{label}</span></li>
        ))}
      </ol>
      <p className="of-sr" aria-live="polite">{v.spoken}</p>
      {leaving && busyRound && <LeaveSlip target={leaving} live={v.phase === 'interview'} onStay={() => setLeaving(null)} />}
      {v.expired ? <Lapsed /> : v.phase === 'briefing' ? <Briefing v={v} extended={extendedTime} />
        : v.phase === 'casefile' ? <CaseFile v={v} />
        : v.phase === 'interview' ? <Interview v={v} onAbandon={() => setLeaving('abandon')} />
        : v.phase === 'verdict' ? <Verdict v={v} onAbandon={() => setLeaving('abandon')} />
        : <Reveal v={v} />}
    </div>
  );
}

function LeaveSlip({ target, live, onStay }: { target: string; live: boolean; onStay: () => void }) {
  const slip = useRef<HTMLDivElement>(null);
  const [before] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => { slip.current?.querySelector('button')?.focus(); }, [target]);
  const abandon = target === 'abandon';
  const back = () => { onStay(); before?.focus?.(); };
  return (
    <div className="of-leave" role="alertdialog" aria-labelledby="of-leave-h" aria-describedby="of-leave-t" ref={slip}
      onKeyDown={(e) => { if (e.key === 'Escape') back(); }}>
      <div>
        <strong id="of-leave-h">{abandon ? 'Abandon this case?' : 'Leave with a case open?'}</strong>
        <p id="of-leave-t">
          {abandon ? 'The clues go in the bin and nothing is scored.'
            : live ? 'The clock keeps running while you are out. The case waits on your desk if you come back in this tab.'
            : 'Your case stays on your desk for a while. You can come back and finish the verdict.'}
        </p>
      </div>
      <div className="of-leave-acts">
        <Button onClick={back}>Stay with the case</Button>
        <Button kind="quiet" onClick={() => { onStay(); if (abandon) desk.reset(); else location.hash = target.slice(1); }}>
          {abandon ? 'Abandon it' : 'Leave anyway'}
        </Button>
      </div>
    </div>
  );
}

function Lapsed() {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); }, []);
  return (
    <div className="of-lapsed">
      <Stamp tone="vermilion" rotate={-5}>Returned to the stacks</Stamp>
      <h1 tabIndex={-1} ref={h}>This case has lapsed</h1>
      <p>The Bureau keeps an open case for about thirty minutes, or until its server restarts. Yours has gone back to the stacks, and nothing was scored.</p>
      <div className="of-acts">
        <Button kind="primary" onClick={() => void desk.next()}>Open a new case</Button>
        <Button onClick={desk.reset}>Back to the briefing</Button>
      </div>
    </div>
  );
}

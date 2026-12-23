// The two timed parts of a crossing: the memory card, then the five questions.
import { useEffect, useRef, useState } from 'react';
import { CATEGORY_LABEL, type TravellerRound } from '../../../shared/types.ts';
import { Button, CategoryIcon, Lens, Panel, Stamp } from '../../instruments/index.tsx';
import { play } from '../../lib/sound.ts';

const STEADY_MS = 8000;
/** The most the ink may run, in px. Letters soften but never disappear. */
const BLUR_MAX = 2.4;

/** Milliseconds left of `ms` since `run` turned true. Reads the clock each time, so a sleeping tab still runs out. */
function useCountdown(run: boolean, ms: number, done: () => void) {
  const [left, setLeft] = useState(ms);
  const fn = useRef(done); fn.current = done;
  useEffect(() => {
    if (!run) return;
    const end = performance.now() + ms;
    const t = setInterval(() => {
      const l = Math.max(0, end - performance.now());
      setLeft(l);
      if (l === 0) { clearInterval(t); fn.current(); }
    }, 100);
    return () => clearInterval(t);
  }, [run, ms]);
  return left;
}

const AROUND = 2 * Math.PI * 26;
function Clock({ left, total, label }: { left: number; total: number; label: string }) {
  const s = Math.ceil(left / 1000), low = left < 10_000;
  return (
    <div className="sh-clock" data-low={low || undefined} role="timer" aria-label={`${s} seconds ${label}`}>
      <svg viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="32" r="30.5" fill="#E3A63B" stroke="#5E3806" /><circle cx="32" cy="32" r="22" fill="#FBF5E3" stroke="#5E3806" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="#7A4A08" strokeWidth="5" opacity=".45" />
        <circle cx="32" cy="32" r="26" fill="none" stroke={low ? '#C83E2C' : '#4C1D95'} strokeWidth="5" strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - left / total)} transform="rotate(-90 32 32)" />
      </svg>
      <b>{s}</b><span>{label}</span>
    </div>
  );
}

export function Dossier({ round, done, leave }: { round: TravellerRound; done: () => void; leave: () => void }) {
  const [gone, setGone] = useState(false);
  const left = useCountdown(!gone, round.memoriseMs, () => { play('warn'); setGone(true); });
  const [lead, ...facts] = round.dossier;
  return (
    <div>
      <header className="sh-bar">
        <h1 tabIndex={-1} aria-live="polite">{gone ? 'The ink has gone' : 'Learn this card'}</h1>
        {!gone && <Clock left={left} total={round.memoriseMs} label="left to read" />}
      </header>
      <div className="sh-card" data-gone={gone || undefined}>
        <div className="sh-card-tab">{round.persona.speculative ? 'Speculative traveller' : 'Memory card'}</div>
        <div className="sh-card-lens">
          <Lens personaId={round.persona.id} blur={gone ? 1 : 0} label={gone ? 'A blurred portrait' : `Portrait of ${round.persona.name}`} />
          <p><b>{gone ? 'You, probably' : round.persona.name}</b><span>{gone ? 'Details smudged in transit' : round.persona.role}</span></p>
        </div>
        {/* Once the time is up the words leave the page entirely, for screen readers too. */}
        {gone ? (
          <div className="sh-card-text sh-card-gone"><i /><i /><i /><i /><i /><p>That is all you get to keep. Answer from what stayed with you.</p></div>
        ) : (
          <div className="sh-card-text"><p className="sh-card-lead">{lead}</p><ul>{facts.map((f) => <li key={f}>{f}</li>)}</ul></div>
        )}
        <span className="sh-card-stamp"><Stamp tone="vermilion" rotate={-7}>{gone ? 'Smudged' : 'Do not photograph'}</Stamp></span>
      </div>
      <div className="sh-actions">
        <Button kind="primary" onClick={done}>{gone ? 'Face the officer' : 'I have it, start the questions'}</Button>
        <Button kind="quiet" onClick={leave}>Leave</Button>
      </div>
    </div>
  );
}

export function Questions({ round, picks, pick, done, leave }: {
  round: TravellerRound; picks: Record<string, string>; pick: (q: string, o: string) => void; done: (late: boolean) => void; leave: () => void;
}) {
  const [i, setI] = useState(0);
  const [steadyAt, setSteadyAt] = useState<number | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const left = useCountdown(true, round.durationMs, () => done(true));
  const q = round.questions[i], n = round.questions.length;
  const spent = round.durationMs - left;
  const steady = steadyAt !== null && spent - steadyAt < STEADY_MS;
  const blur = steady ? 0 : (spent / round.durationMs) * BLUR_MAX;
  const move = (to: number) => { setI(to); play('paper'); requestAnimationFrame(() => title.current?.focus()); };
  const last = i === n - 1, gap = round.questions.findIndex((x) => !picks[x.questionId]);
  return (
    <div className="sh-qs">
      <header className="sh-bar">
        <h1 tabIndex={-1}>Answer as {round.persona.name}</h1>
        <Clock left={left} total={round.durationMs} label="for all five" />
      </header>
      <ol className="sh-dots" aria-label="Questions">
        {round.questions.map((x, k) => (
          <li key={x.questionId}><button type="button" aria-current={k === i ? 'step' : undefined} data-done={!!picks[x.questionId] || undefined}
            aria-label={`Question ${k + 1}${picks[x.questionId] ? ', answered' : ''}`} onClick={() => move(k)}>{k + 1}</button></li>
        ))}
      </ol>
      <Panel className="sh-q">
        <div className="sh-q-head">
          <span className="sh-q-cat"><CategoryIcon category={q.category} size={30} />{CATEGORY_LABEL[q.category]}</span>
          <Button kind="quiet" onClick={() => { setSteadyAt(spent); play('ratchet'); }} disabled={steady}>{steady ? 'Holding steady' : 'Steady the page'}</Button>
        </div>
        <h2 ref={title} tabIndex={-1} id="sh-q-text" style={{ filter: blur < 0.1 ? 'none' : `blur(${blur.toFixed(1)}px)` }}>{q.text}</h2>
        <div className="sh-opts" role="radiogroup" aria-labelledby="sh-q-text">
          {q.options.map((o) => (
            <label key={o.id} className="sh-opt"><input type="radio" name={q.questionId} checked={picks[q.questionId] === o.id} onChange={() => pick(q.questionId, o.id)} /><span>{o.text}</span></label>
          ))}
        </div>
      </Panel>
      <div className="sh-actions">
        <Button disabled={i === 0} onClick={() => move(i - 1)}>Back</Button>
        {!last && <Button kind="primary" onClick={() => move(i + 1)}>{picks[q.questionId] ? 'Next question' : 'Skip for now'}</Button>}
        {last && gap >= 0 && gap !== i && <Button onClick={() => move(gap)}>Go to question {gap + 1}</Button>}
        {(last || gap < 0) && <Button kind={last ? 'primary' : 'secondary'} onClick={() => done(false)}>{gap < 0 ? 'Finish answering' : 'Finish with gaps'}</Button>}
        <Button kind="quiet" onClick={leave}>Leave</Button>
      </div>
    </div>
  );
}

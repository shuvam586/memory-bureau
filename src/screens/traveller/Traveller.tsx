import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { FEELINGS, type Feeling, type TravellerResult, type TravellerRound, type TravellerSubmission } from '../../../shared/types.ts';
import { Button, Lens, MemoryGlyph, OrbitSlider, Panel, Stamp } from '../../instruments/index.tsx';
import { api, ApiFailure } from '../../lib/api.ts';
import { getSettings, setSettings, useSettings } from '../../lib/settings.ts';
import { play } from '../../lib/sound.ts';
import { Dossier, Questions } from './Crossing.tsx';
import { Result } from './Result.tsx';
import './traveller.css';

type Phase = 'intro' | 'dossier' | 'questions' | 'final' | 'confirm' | 'result' | 'expired';
const LIVE: Phase[] = ['dossier', 'questions', 'final', 'confirm'];
const NOTE_MAX = 200;
const FEELING_NOTE: Record<Feeling, string> = { warm: 'Like tea', uneasy: 'Like a missed stair', funny: 'Like a pun', nostalgic: 'Like old paper' };

export default function Traveller() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<TravellerRound | null>(null);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [verdict, setVerdict] = useState<'real' | 'fiction' | null>(null);
  const [confidence, setConfidence] = useState(0.75);
  const [feeling, setFeeling] = useState<Feeling | null>(null);
  const [note, setNote] = useState('');
  const [result, setResult] = useState<TravellerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [timedOut, setTimedOut] = useState(false);
  const [leaving, setLeaving] = useState<string | null>(null); // where to, or '' for the start of this screen
  const root = useRef<HTMLDivElement>(null);
  const lock = useRef(false), alive = useRef(true), first = useRef(true);
  const live = LIVE.includes(phase);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Each stage starts at its title.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    scrollTo(0, 0);
    root.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [phase, round]);
  // Links elsewhere on the page ask first while a crossing is under way.
  useEffect(() => {
    if (!live) { setLeaving(null); return; }
    const ask = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#/"]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault(); setLeaving(a.getAttribute('href'));
    };
    const shut = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener('click', ask, true); addEventListener('beforeunload', shut);
    return () => { document.removeEventListener('click', ask, true); removeEventListener('beforeunload', shut); };
  }, [live]);

  const begin = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const r = await api.newTraveller({ extendedTime: getSettings().extendedTime });
      if (!alive.current) return;
      setRound(r); setPicks({}); setVerdict(null); setConfidence(0.75); setFeeling(null); setNote(''); setResult(null); setTimedOut(false);
      play('paper'); setPhase('dossier');
    } catch (e) { if (alive.current) setError((e as Error).message); } finally { lock.current = false; if (alive.current) setBusy(false); }
  };
  const submit = async () => {
    if (lock.current || !round || !verdict || !feeling) return;
    lock.current = true; setBusy(true); setError('');
    const body: TravellerSubmission = {
      answers: Object.entries(picks).map(([questionId, optionId]) => ({ questionId, optionId })), verdict, confidence, feeling,
      ...(note.trim() ? { statement: note.trim() } : {}),
    };
    try {
      const r = await api.submitTraveller(round.roundId, body);
      setSettings({ atlasUnlocked: true });
      if (!alive.current) return;
      setResult(r); play('stamp'); setPhase('result');
    } catch (e) {
      if (!alive.current) return;
      if (e instanceof ApiFailure && (e.code === 'round_expired' || e.code === 'not_found')) setPhase('expired');
      else setError((e as Error).message);
    } finally { lock.current = false; if (alive.current) setBusy(false); }
  };
  const finishQuestions = useCallback((late: boolean) => { setTimedOut(late); if (late) play('warn'); setPhase('final'); }, []);
  const leave = () => {
    const to = leaving;
    setLeaving(null); setRound(null); setPhase('intro');
    if (to) setTimeout(() => { location.hash = to; }); // after the guard has been taken down
  };
  const answered = round ? round.questions.filter((q) => picks[q.questionId]).length : 0;

  return (
    <div ref={root} className="sh-page sh-trav" data-phase={phase}>
      {leaving !== null && (
        <div className="sh-leave" role="alertdialog" aria-label="Leave this crossing?">
          <p><b>Leave this crossing?</b> Your answers so far will not be kept. The clock does not stop while you decide.</p>
          <Button kind="primary" autoFocus onClick={() => setLeaving(null)}>Stay</Button>
          <Button onClick={leave}>Leave</Button>
        </div>
      )}
      {phase === 'intro' && <Intro busy={busy} error={error} begin={begin} />}
      {phase === 'dossier' && round && <Dossier key={round.roundId} round={round} leave={() => setLeaving('')} done={() => { play('paper'); setPhase('questions'); }} />}
      {phase === 'questions' && round && (
        <Questions round={round} picks={picks} pick={(q, o) => { play('pin'); setPicks((p) => ({ ...p, [q]: o })); }} done={finishQuestions} leave={() => setLeaving('')} />
      )}

      {phase === 'final' && round && (
        <form onSubmit={(e) => {
          e.preventDefault();
          if (verdict && feeling) { setError(''); setPhase('confirm'); } else setError(!verdict ? 'Choose real or fiction first.' : 'Choose how it felt first.');
        }}>
          <p className="sh-eyebrow">{timedOut ? `Time is up. ${answered} of ${round.questions.length} answered, and that is allowed.` : `${answered} of ${round.questions.length} answered. This part has no countdown.`}</p>
          <h1 tabIndex={-1}>Did it really happen?</h1>
          <blockquote className="sh-claim">{round.claimText}</blockquote>
          <Panel className="sh-final-panel">
            <fieldset>
              <legend>The memory on your card was</legend>
              <div className="sh-choice2">
                {(['real', 'fiction'] as const).map((v) => (
                  <label key={v} className="sh-choice">
                    <input type="radio" name="verdict" checked={verdict === v} onChange={() => { setVerdict(v); setError(''); play('pin'); }} />
                    <MemoryGlyph fictionScore={v === 'real' ? 0 : 1} size={26} /><b>{v === 'real' ? 'Real' : 'Fiction'}</b>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="sh-sure"><h2>How sure are you?</h2><OrbitSlider value={confidence} onChange={setConfidence} /></div>
            <fieldset>
              <legend>And how did the memory feel?</legend>
              <div className="sh-choice4">
                {FEELINGS.map((f) => (
                  <label key={f} className="sh-choice" style={{ '--halo': `var(--feel-${f})` } as CSSProperties}>
                    <input type="radio" name="feeling" checked={feeling === f} onChange={() => { setFeeling(f); setError(''); play('pin'); }} />
                    <i className="sh-halo" /><span><b>{f}</b><small>{FEELING_NOTE[f]}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="sh-note">
              <label htmlFor="sh-note">A declaration for future officers (optional)</label>
              <textarea id="sh-note" rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} aria-describedby="sh-note-help" placeholder="I would like it noted that the kettle was fine when I left." />
              <p id="sh-note-help"><span>Reviewed before anyone else sees it. Please leave out names, addresses and anything private.</span><span>{note.length}/{NOTE_MAX}</span></p>
            </div>
          </Panel>
          {error && <p className="sh-error" role="alert">{error}</p>}
          <div className="sh-actions"><Button kind="primary" type="submit">Review my form</Button><Button kind="quiet" onClick={() => setLeaving('')}>Leave</Button></div>
        </form>
      )}

      {phase === 'confirm' && round && verdict && feeling && (
        <Panel className="sh-confirm">
          <p className="sh-eyebrow">Form 12, in triplicate</p>
          <h1 tabIndex={-1}>Sign here, and only once</h1>
          <dl>
            <div><dt>Answered</dt><dd>{answered} of {round.questions.length} questions</dd></div>
            <div><dt>Your verdict</dt><dd>{verdict === 'real' ? 'Real' : 'Fiction'}, {Math.round(confidence * 100)}% sure</dd></div>
            <div><dt>It felt</dt><dd>{feeling}</dd></div>
            <div><dt>Declaration</dt><dd>{note.trim() || 'None'}</dd></div>
          </dl>
          <p>Once stamped, this cannot be changed. Your answers may be shown, without any name, to future officers. Hand it in within five minutes of the last question, or the answers will not count.</p>
          {error && <p className="sh-error" role="alert">{error} Your form is still here.</p>}
          <div className="sh-actions">
            <Button kind="primary" aria-disabled={busy || undefined} onClick={submit}>{busy ? 'Stamping' : error ? 'Try again' : 'Stamp and submit'}</Button>
            <Button disabled={busy} onClick={() => { setError(''); setPhase('final'); }}>Go back and change it</Button>
          </div>
        </Panel>
      )}
      {phase === 'result' && result && round && <Result r={result} round={round} again={begin} busy={busy} error={error} />}
      {phase === 'expired' && (
        <Panel className="sh-confirm">
          <h1 tabIndex={-1}>This crossing has lapsed</h1>
          <p>The Bureau keeps an open file for thirty minutes, and this one has gone back to the archive. Nothing was saved. You can start a new crossing now.</p>
          {error && <p className="sh-error" role="alert">{error}</p>}
          <div className="sh-actions"><Button kind="primary" disabled={busy} onClick={begin}>Start a new crossing</Button></div>
        </Panel>
      )}
    </div>
  );
}

function Intro({ busy, error, begin }: { busy: boolean; error: string; begin: () => void }) {
  const { extendedTime } = useSettings();
  const k = extendedTime ? 1.5 : 1;
  return (
    <div className="sh-trav-intro">
      <div>
        <p className="sh-eyebrow">Departures, counter 2</p>
        <h1 tabIndex={-1}>You are the one being questioned</h1>
        <p className="sh-lede">You will be given a year and a life. Learn your card quickly, because crossing smudges it. Then answer as that person would.</p>
        <ol className="sh-steps">
          <li><b>{12 * k} seconds</b> with your memory card.</li>
          <li><b>{60 * k} seconds</b> for five questions. Some answers belong to other years, and some never happened.</li>
          <li><b>No countdown</b> on the last one: was the memory real, and how sure are you?</li>
        </ol>
        {error && <p className="sh-error" role="alert">{error}</p>}
        <div className="sh-actions">
          <Button kind="primary" disabled={busy} onClick={begin}>{busy ? 'Assigning a year' : 'Assign me a year'}</Button>
          <span className="sh-hint">{extendedTime ? 'Extra time is on.' : 'Need longer? Turn on extra time in Settings.'}</span>
        </div>
      </div>
      <div className="sh-pass" aria-hidden>
        <div className="sh-pass-head"><b>Temporal transit pass</b><span>Not valid for return</span></div>
        <div className="sh-pass-lens"><Lens personaId="unknown" blur={0.25} label="" /></div>
        <dl>
          <div><dt>Name</dt><dd>To be assigned</dd></div><div><dt>Year</dt><dd>19__ or 20__</dd></div><div><dt>Purpose</dt><dd>Remembering</dd></div>
        </dl>
        <div className="sh-pass-stamp"><Stamp rotate={-9}>One way</Stamp></div>
      </div>
    </div>
  );
}

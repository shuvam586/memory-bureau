import { useState } from 'react';
import { Button, EraCompass, MemoryGlyph, OrbitSlider } from '../../instruments/index.tsx';
import { FEELINGS, type Feeling } from '../../../shared/types.ts';
import { beliefFrom, calibrationPoints, MAX } from '../../../shared/scoring.ts';
import { CROSS, STAMP } from './ClueTicket.tsx';
import { mmss } from './clock.ts';
import { desk, type DeskView } from './desk.ts';

const FEEL: Record<Feeling, string> = { warm: 'Warm', uneasy: 'Uneasy', funny: 'Funny', nostalgic: 'Nostalgic' };

export function Verdict({ v, onAbandon }: { v: DeskView; onAbandon: () => void }) {
  const r = v.round!;
  const [tried, setTried] = useState(false);
  const sending = v.pending?.kind === 'submit';
  const missing = [!v.eraSet && 'a year', !v.verdict && 'real or fiction', !v.feeling && 'a feeling'].filter(Boolean) as string[];
  const pct = Math.round(v.confidence * 100);
  const right = v.verdict ? calibrationPoints(beliefFrom(v.verdict, v.confidence), v.verdict === 'fiction' ? 1 : 0) : 0;
  const wrong = v.verdict ? calibrationPoints(beliefFrom(v.verdict, v.confidence), v.verdict === 'fiction' ? 0 : 1) : 0;
  const kept = v.clues.filter((c) => !c.faded);

  const submit = () => {
    setTried(true);
    if (missing.length) {
      document.querySelector<HTMLElement>(!v.eraSet ? '.of-v-form [role=slider], .of-v-form input[type=range]' : !v.verdict ? '.of-bet input' : '.of-feel input')?.focus();
      return;
    }
    void desk.submit();
  };

  return (
    <div className="of-verdict">
      <header className="of-v-head">
        <p className="of-form">{v.closedBy === 'clock' ? 'Time ran out and the interview closed itself.' : `Interview closed with ${mmss(v.leftMs)} left.`} No clock on this part.</p>
        <h1 tabIndex={-1}>Your verdict</h1>
      </header>
      <div className="of-v-cols">
        <form className="of-v-form" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <section aria-labelledby="of-v1">
            <h2 id="of-v1"><span aria-hidden>1</span>Which year are they from?</h2>
            <EraCompass value={v.era} papers={[r.papersStart, r.papersEnd]} disabled={sending} onChange={(year) => desk.dispatch({ type: 'era', year })} />
            {!v.eraSet && <p className={tried ? 'of-miss' : 'of-aside of-v-year'}>{tried ? 'Move the needle to your year.' : 'You have not moved the needle yet. It rests mid-scale, which is not a hint.'}</p>}
          </section>

          <fieldset className="of-bet" disabled={sending} aria-describedby={tried && !v.verdict ? 'of-miss-1' : undefined}>
            <legend><span aria-hidden>2</span>Was the central claim real or fiction?</legend>
            <blockquote>{r.claimText}</blockquote>
            <div className="of-bet-row">
              {(['real', 'fiction'] as const).map((k) => (
                <label key={k}>
                  <input type="radio" name="verdict" checked={v.verdict === k} onChange={() => desk.dispatch({ type: 'verdict', verdict: k })} />
                  <span><MemoryGlyph fictionScore={k === 'real' ? 0 : 1} size={26} /><b>{k === 'real' ? 'Real' : 'Fiction'}</b><small>{k === 'real' ? 'It happened, more or less as told' : 'A shared false memory'}</small></span>
                </label>
              ))}
            </div>
            {tried && !v.verdict && <p className="of-miss" id="of-miss-1">Choose real or fiction.</p>}
          </fieldset>

          <section className="of-sure" aria-labelledby="of-v3">
            <h2 id="of-v3"><span aria-hidden>3</span>How sure are you?</h2>
            <div className="of-sure-row">
              <OrbitSlider value={v.confidence} disabled={sending} onChange={(value) => desk.dispatch({ type: 'confidence', value })} />
              <div className="of-stakes">
                {v.verdict ? (
                  <>
                    <p>At <b>{pct}%</b> sure it is {v.verdict === 'real' ? 'real' : 'fiction'}:</p>
                    <dl>
                      <div><dt>If you are right</dt><dd><span><i style={{ width: `${(right / MAX.calibration) * 100}%` }} /></span><b>+{right}</b></dd></div>
                      <div data-wrong><dt>If you are wrong</dt><dd><span><i style={{ width: `${(wrong / MAX.calibration) * 100}%` }} /></span><b>+{wrong}</b></dd></div>
                    </dl>
                    <p className="of-aside">
                      {pct >= 95 ? 'Near certainty. If this is wrong you get next to nothing for it.'
                        : pct <= 55 ? 'A coin toss, honestly declared. You are paid nearly the same either way.'
                        : 'Set it to what you truly believe. That is always the best bet.'} Partly true claims fall in between.
                    </p>
                  </>
                ) : <p className="of-aside">Choose real or fiction first, and this will show what your confidence is worth.</p>}
              </div>
            </div>
          </section>

          <fieldset className="of-feel" disabled={sending} aria-describedby={tried && !v.feeling ? 'of-miss-2' : undefined}>
            <legend><span aria-hidden>4</span>How did the memory make you feel?</legend>
            <div className="of-feel-row">
              {FEELINGS.map((f) => (
                <label key={f} data-feel={f}>
                  <input type="radio" name="feeling" checked={v.feeling === f} onChange={() => desk.dispatch({ type: 'feeling', feeling: f })} />
                  <span><i aria-hidden />{FEEL[f]}</span>
                </label>
              ))}
            </div>
            <p className="of-aside">Worth no points. It colours your mark in the Memory Atlas.</p>
            {tried && !v.feeling && <p className="of-miss" id="of-miss-2">Choose a feeling.</p>}
          </fieldset>

          <div className="of-acts of-v-send">
            <Button kind="primary" type="submit" aria-disabled={sending}>{sending ? 'Filing…' : v.error ? 'Try filing again' : 'Stamp the verdict'}</Button>
            <span className="of-aside" role="status">
              {tried && missing.length > 0 ? `Still needed: ${missing.join(', ')}.` : 'Final once stamped.'}
            </span>
          </div>
          {v.error && <p className="of-error" role="alert">{v.error} Your answers are still here.</p>}
        </form>

        <aside className="of-kept" aria-labelledby="of-kept-h">
          <h2 id="of-kept-h">What you still have</h2>
          {kept.length === 0 ? <p>{v.clues.length ? 'Every answer faded. You are working from your own memory now, which is rather the point.' : 'No questions were answered. A bold approach.'}</p> : (
            <ol>
              {kept.map((c) => (
                <li key={c.clue.id}>
                  <p className="of-clue-q">{c.clue.questionText}</p>
                  <p className="of-clue-a">{c.clue.text}</p>
                  {(c.clue.stamp !== 'testimony' || c.cross) && (
                    <p className="of-kept-tags">
                      {c.clue.stamp !== 'testimony' && <span>{STAMP[c.clue.stamp]}</span>}
                      {c.cross && <span data-verdict={c.cross.verdict}>{CROSS[c.cross.verdict]}</span>}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
          {v.riddle?.status === 'riddle' && <p className="of-kept-riddle"><b>Betal said:</b> {v.riddle.text}</p>}
          <button type="button" className="of-link" onClick={onAbandon}>Abandon case</button>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Button, EraCompass, MemoryGlyph, Stamp } from '../../instruments/index.tsx';
import type { DigResponse, OfficerResult, RevealItem, Source } from '../../../shared/types.ts';
import { FREE_QUESTIONS, MAX } from '../../../shared/scoring.ts';
import { api } from '../../lib/api.ts';
import { go } from '../../lib/router.ts';
import { useSettings } from '../../lib/settings.ts';
import { composed, quoted, STAMP } from './ClueTicket.tsx';
import { mmss } from './clock.ts';
import { desk, type DeskView } from './desk.ts';
import { NodeFlight } from './NodeFlight.tsx';

const GRADES: [number, string][] = [[850, 'Exemplary'], [700, 'Sound work'], [500, 'Passable'], [300, 'See me'], [0, 'Refile this']];
export const truth = (f: number) => (f > 0.75 ? 'Fiction' : f < 0.25 ? 'Real' : 'Partly true');

/** Counts up once, after the stamp has landed. Reduced motion shows the total at once. */
function useCountUp(to: number, delay: number, ms: number) {
  const { reducedMotion } = useSettings();
  const [n, setN] = useState(reducedMotion ? to : 0);
  useEffect(() => {
    if (reducedMotion) { setN(to); return; }
    const t0 = performance.now() + delay; let f = 0;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setN(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) f = requestAnimationFrame(step);
    };
    f = requestAnimationFrame(step);
    return () => cancelAnimationFrame(f);
  }, [to, delay, ms, reducedMotion]);
  return n;
}

export function Reveal({ v }: { v: DeskView }) {
  const res = v.result!;
  const { score } = res;
  const off = Math.abs(res.eraGuess - res.originYear);
  const shown = useCountUp(score.total, 700, 1400);
  const said = Math.round(res.node.confidence * 100);
  const verdict = res.node.belief > 0.5 ? 'fiction' : res.node.belief < 0.5 ? 'real' : v.verdict;
  const best = score.total > v.previousBest;
  const bars: [string, number, number, string][] = [
    ['Year', score.era, MAX.era, off === 0 ? 'Exactly right' : `Off by ${off} ${off === 1 ? 'year' : 'years'}`],
    ['Honest confidence', score.calibration, MAX.calibration, `You said ${said}% sure`],
    ['Few questions', score.efficiency, MAX.efficiency, `${res.node.questionsAsked} asked`],
    ['Time in hand', score.time, MAX.time, `${mmss(v.leftMs)} left`],
  ];
  return (
    <div className="of-reveal">
      <section className="of-r-hero">
        <div className="of-r-year">
          <p className="of-form">Case {v.round!.caseNo}, closed</p>
          <h1 tabIndex={-1}><span>{v.round!.persona.name} came from</span> <b>{res.originYear}</b></h1>
          <p className="of-r-off">
            {off === 0 ? 'You said the very same year.' : <>You said <b>{res.eraGuess}</b>, {off} {off === 1 ? 'year' : 'years'} too {res.eraGuess > res.originYear ? 'late' : 'early'}.</>}
          </p>
          <EraCompass value={res.eraGuess} answer={res.originYear} papers={[v.round!.papersStart, v.round!.papersEnd]} disabled onChange={() => {}} />
        </div>
        <div className="of-r-score">
          <div className="of-r-stamp"><Stamp tone="vermilion" rotate={-9} animate>{GRADES.find(([min]) => score.total >= min)![1]}</Stamp></div>
          <h2>Score</h2>
          <p className="of-r-total"><b aria-hidden>{shown}</b><span className="of-sr">{score.total}</span> <span>of 1000</span></p>
          <p className="of-aside">{v.previousBest === 0 ? 'First case on your record.' : best ? `A new personal best. The old one was ${v.previousBest}.` : `Your best is ${v.previousBest}.`}</p>
          <dl className="of-bars">
            {bars.map(([name, n, max, note], i) => (
              <div key={name}>
                <dt>{name}<span>{note}</span></dt>
                <dd><i><u style={{ width: `${(n / max) * 100}%`, animationDelay: `${0.8 + i * 0.18}s` }} /></i><b>{n}</b><span>/ {max}</span></dd>
              </div>
            ))}
          </dl>
          {res.node.questionsAsked < FREE_QUESTIONS ? <p className="of-aside">Question and time points need {FREE_QUESTIONS} answers behind them. A guess is not an interview.</p>
            : off > 5 && <p className="of-aside">Question and time points shrink when the year is far off.</p>}
        </div>
      </section>

      <section className="of-r-claim" aria-labelledby="of-r-claim-h">
        <div className="of-r-truth">
          <p className="of-form">They swore: {quoted(res.central.claimText)}</p>
          <h2 id="of-r-claim-h"><MemoryGlyph fictionScore={res.central.fictionScore} size={34} />{truth(res.central.fictionScore)}</h2>
          <p className="of-r-actual">{res.central.actualVersion ?? res.central.text}</p>
          <p className="of-r-said">
            You called it {verdict}, {said}% sure, for {score.calibration} of {MAX.calibration} points.{' '}
            {sayCalibration(res, verdict)}
          </p>
          <Sources sources={res.central.sources} speculative={res.central.speculative} />
          <Dig entryId={res.central.entryId} />
        </div>
        <NodeFlight node={res.node} />
      </section>

      <section className="of-examiner" aria-labelledby="of-ex-h" aria-busy={v.examiner.status === 'loading'}>
        <h2 id="of-ex-h">The Examiner writes</h2>
        <div role="status">
          {v.examiner.status === 'ready' ? <><p className="of-ex-text">{v.examiner.text}</p><p className="of-by">{composed(v.examiner.composedBy)}</p></>
            : v.examiner.status === 'failed' ? <p>The Examiner&rsquo;s note did not arrive. Your score is safe. <button type="button" className="of-link" onClick={() => void desk.loadVerdict()}>Ask again</button></p>
            : <p className="of-ex-wait">Sharpening a pencil…</p>}
        </div>
      </section>

      <section className="of-src" aria-labelledby="of-src-h">
        <h2 id="of-src-h">Where each answer came from</h2>
        {res.clues.length === 0 ? <p>No answers were given, so there is nothing to source.</p> : (
          <ol>
            {res.clues.map(({ clue, items }) => (
              <li key={clue.id}>
                <div className="of-src-said">
                  <h3>{clue.questionText}</h3>
                  <p>{quoted(clue.text)}</p>
                  <p className="of-aside">{STAMP[clue.stamp]}{clue.stamp === 'reconstructed' && `. ${composed(clue.composedBy)}`}</p>
                </div>
                <div className="of-src-items">
                  {items.length === 0 && <p className="of-aside">Nothing in the Record stands behind this answer.</p>}
                  {items.map((it) => <Item key={it.entryId} it={it} />)}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <nav className="of-r-acts" aria-label="What next">
        <Button kind="primary" onClick={() => void desk.next()}>Next case</Button>
        <Button onClick={() => go('atlas', { node: res.node.id })}>See it in the Atlas</Button>
        <Button kind="quiet" onClick={() => go('futures')}>Futures</Button>
      </nav>
    </div>
  );
}

function sayCalibration(r: OfficerResult, verdict: string | null) {
  const f = r.central.fictionScore; const sure = r.node.confidence;
  if (f >= 0.25 && f <= 0.75) return 'It was a bit of both, so moderate confidence paid best.';
  const correct = (f > 0.5) === (verdict === 'fiction');
  if (correct) return sure >= 0.7 ? 'Sure, and right to be.' : 'Right, with more doubt than you needed.';
  return sure >= 0.8 ? 'This is how a shared false memory works: it feels exactly like a real one.' : 'Wrong, but your doubt saved you some points.';
}

function Item({ it }: { it: RevealItem }) {
  const rumour = it.kind === 'rumour';
  const label = it.speculative ? 'Speculative fiction' : rumour ? truth(it.fictionScore) === 'Real' ? 'Rumour, mostly true' : truth(it.fictionScore) === 'Fiction' ? 'Rumour, fiction' : 'Rumour, partly true' : 'On record';
  return (
    <article className="of-item" data-kind={it.speculative ? 'speculative' : it.kind}>
      <p className="of-item-label"><MemoryGlyph fictionScore={it.speculative ? 1 : it.fictionScore} size={18} />{label}</p>
      <p>{it.text}</p>
      {rumour && it.actualVersion && <p className="of-item-actual"><b>What is actually so:</b> {it.actualVersion}</p>}
      <Sources sources={it.sources} speculative={it.speculative} />
      {!it.speculative && <Dig entryId={it.entryId} />}
    </article>
  );
}

function Sources({ sources, speculative }: { sources: Source[]; speculative: boolean }) {
  if (!sources.length) return <p className="of-aside">{speculative ? 'Made up for this game, so there is no source.' : 'No sources stored.'}</p>;
  return (
    <ul className="of-links">
      {sources.map((s) => (
        <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<span className="of-sr"> (opens in a new tab)</span></a><p>{s.snippet}</p></li>
      ))}
    </ul>
  );
}

const VIA = { 'claude-web-search': 'Found by AI web search', wikipedia: 'Found on Wikipedia' } as const;
function Dig({ entryId }: { entryId: string }) {
  const [s, setS] = useState<{ busy?: boolean; got?: DigResponse; error?: string }>({});
  const dig = async () => {
    if (s.busy) return;
    setS({ busy: true });
    try { setS({ got: await api.dig(entryId) }); } catch (e) { setS({ error: (e as Error).message }); }
  };
  return (
    <div className="of-dig">
      {!s.got && <button type="button" className="of-link" aria-disabled={s.busy} onClick={() => void dig()}>{s.busy ? 'Digging…' : s.error ? 'Try digging again' : 'Dig deeper'}</button>}
      <div role="status">
        {s.error && <p className="of-error">{s.error}</p>}
        {s.got && (s.got.status === 'found' ? (
          <><p className="of-dig-via">{VIA[s.got.via]}. Not checked by the Bureau.</p><Sources sources={s.got.sources.slice(0, 3)} speculative={false} /></>
        ) : <p className="of-aside">{s.got.message ?? (s.got.status === 'none' ? 'Nothing further turned up.' : 'The outside search is not available right now.')}</p>)}
      </div>
    </div>
  );
}

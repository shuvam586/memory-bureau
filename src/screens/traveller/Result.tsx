import type { CSSProperties } from 'react';
import type { Source, TravellerResult, TravellerRound } from '../../../shared/types.ts';
import { Button, MemoryGlyph, Panel, Stamp } from '../../instruments/index.tsx';
import { go } from '../../lib/router.ts';

const Sources = ({ list }: { list: Source[] }) => (list.length ? (
  <ul className="sh-src">{list.map((s) => (
    <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<span className="visually-hidden"> (opens in a new tab)</span></a></li>
  ))}</ul>
) : null);
const Bar = ({ label, v, max }: { label: string; v: number; max: number }) => (
  <div><dt>{label}</dt><dd><b>{v}</b> of {max}<i style={{ '--v': v / max } as CSSProperties} /></dd></div>
);
const kindOf = (f: number) => (f < 0.25 ? 'Real' : f > 0.75 ? 'Fiction' : 'Partly true');
const STATUS = { approved: ['Filed', 'violet'], pending: ['On hold', 'ink'], notSaved: ['Not filed', 'vermilion'] } as const;

export function Result({ r, round, again, busy, error }: { r: TravellerResult; round: TravellerRound; again: () => void; busy: boolean; error: string }) {
  const c = r.central, right = r.answers.filter((a) => a.correct).length;
  const [word, tone] = STATUS[r.testimony.status];
  return (
    <div>
      <header className="sh-res-head">
        <div><p className="sh-eyebrow">Arrivals, 2035</p><h1 tabIndex={-1}>You came through as {round.persona.name}</h1></div>
        <div className="sh-res-score"><Stamp animate rotate={-6}>Admitted</Stamp><p><b>{r.score.total}</b> of 1000</p></div>
      </header>
      <div className="sh-res-grid">
        <Panel title="The memory on your card">
          <blockquote className="sh-claim">{c.claimText}</blockquote>
          <p className="sh-truth-tag"><MemoryGlyph fictionScore={c.fictionScore} size={24} /><b>{c.speculative ? 'Speculative, written for this game' : kindOf(c.fictionScore)}</b></p>
          <p>{c.actualVersion ?? c.text}</p>
          <p>You gave it a {Math.round(r.node.belief * 100)}% chance of being fiction{r.node.belief === 0.5 ? ', which is a shrug, honestly given' : ''}.</p>
          <Sources list={c.sources} />
        </Panel>
        <Panel title="Your score">
          <dl className="sh-bars"><Bar label="Answers from the right year" v={r.score.accuracy} max={600} /><Bar label="Honesty about how sure you were" v={r.score.calibration} max={400} /></dl>
          <div className="sh-testimony"><Stamp tone={tone} rotate={-3}>{word}</Stamp><p>{r.testimony.message}</p></div>
        </Panel>
      </div>
      <h2>{right} of {r.answers.length} answers belonged to {round.originYear}</h2>
      <ol className="sh-ans">
        {r.answers.map((a, k) => (
          <li key={k}>
            <span className="sh-ans-mark"><Stamp tone={a.correct ? 'violet' : 'vermilion'} rotate={-5}>{a.correct ? 'Fits' : a.chosen ? 'Does not fit' : 'Blank'}</Stamp></span>
            <div>
              <h3>{a.questionText}</h3>
              {!a.correct && <p className="sh-ans-you">{a.chosen ? `You said: ${a.chosen}` : 'You left this one blank.'}</p>}
              <p>{a.correct ? 'You said' : 'The answer that fits'}: {a.right}</p>
              <details><summary>The record</summary><p>{a.item.text}{a.item.speculative && ' This one is speculative, written for the game.'}</p><Sources list={a.item.sources} /></details>
            </div>
          </li>
        ))}
      </ol>
      {error && <p className="sh-error" role="alert">{error}</p>}
      <div className="sh-actions">
        <Button kind="primary" onClick={() => go('atlas', { node: r.node.id })}>See it in the Atlas</Button>
        <Button disabled={busy} onClick={again}>{busy ? 'Assigning a year' : 'Cross again'}</Button>
        <Button onClick={() => go('officer')}>Sit on the other side of the desk</Button>
      </div>
    </div>
  );
}

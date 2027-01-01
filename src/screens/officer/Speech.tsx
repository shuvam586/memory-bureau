import { useEffect, useState } from 'react';
import { MAX } from '../../../shared/scoring.ts';
import type { OfficerAnswer } from '../../../shared/types.ts';
import { answerTo, asksLeft, game, type Game } from './game.ts';

const CHAR_MS = 17;
const SOURCE: Record<OfficerAnswer['stamp'], string> = {
  testimony: '', player: 'Answered by another player on a crossing.', reconstructed: 'Pieced together from the records of their time',
};
const source = (a: OfficerAnswer) => SOURCE[a.stamp] + (a.stamp === 'reconstructed' ? (a.composedBy === 'claude' ? ' by Claude, an AI.' : '.') : '');

/** The box at the bottom left: whatever is being said at the counter, or your notes while you choose the year. */
export function Speech({ g, reduced, onTalking }: { g: Game; reduced: boolean; onTalking: (on: boolean) => void }) {
  const a = answerTo(g, g.shown);
  const live = g.error || g.phase === 'closed' ? '' : g.waiting && g.waiting !== 'guess' ? 'Waiting for an answer' : g.phase === 'asking' ? (a?.text ?? g.round?.note ?? '') : '';
  return <div className="of-speech"><p className="visually-hidden" role="status">{live}</p><Words g={g} reduced={reduced} onTalking={onTalking} /></div>;
}

function Words({ g, reduced, onTalking }: { g: Game; reduced: boolean; onTalking: (on: boolean) => void }) {
  const { round, phase, waiting, error, result } = g;
  const first = round?.persona.name.split(' ')[0];
  const notes = phase === 'dating' && <Notes g={g} />;
  if (error) return (<>
    <div className="of-trouble" role="alert">
      <p>{error}</p>
      {g.lost || !round ? <button type="button" className="of-go" onClick={() => void game.next()}>{g.lost ? 'Call someone else' : 'Try again'}</button> : <p className="of-fine">Nothing was spent. Try that again.</p>}
    </div>{notes}</>
  );
  if (!round) return <p className="of-said">Calling the next traveller</p>;
  if (result) return <Ruling g={g} />;
  if (notes) return notes;
  if (waiting) return <><p className="of-asked">{round.questions.find((q) => q.id === waiting)?.text}</p><p className="of-said of-think" aria-hidden><i /><i /><i /></p></>;
  const a = answerTo(g, g.shown);
  if (!a) return <Typed key="hello" text={round.note} reduced={reduced} onTalking={onTalking} quiet after={<p className="of-fine">Work out which year {first} left. Ask away.</p>} />;
  return (
    <>
      <p className="of-asked">{a.questionText}</p>
      <Typed key={a.questionId} text={a.text} reduced={reduced} onTalking={onTalking}
        after={<p className="of-fine">{source(a)}{!asksLeft(g) && ' That was your last question.'}</p>} />
    </>
  );
}

const Notes = ({ g }: { g: Game }) => (
  <div className="of-notes" tabIndex={0} role="region" aria-label="Your notes">
    <h2>{g.answers.length === 1 ? 'Your one answer' : `Your ${g.answers.length} answers`}</h2>
    <ol>{g.answers.map((a) => <li key={a.questionId}><span>{a.questionText}</span><p>{a.text}</p></li>)}</ol>
  </div>
);

/** Comes out a letter at a time. The unsaid part holds its place, and a press says it all at once. */
function Typed({ text, reduced, quiet, onTalking, after }: { text: string; reduced: boolean; quiet?: boolean; onTalking: (on: boolean) => void; after: React.ReactNode }) {
  const [n, setN] = useState(reduced ? text.length : 0);
  const done = n >= text.length;
  useEffect(() => {
    if (done) return;
    const t0 = performance.now() - n * CHAR_MS;
    const t = setInterval(() => setN(Math.min(text.length, Math.ceil((performance.now() - t0) / CHAR_MS))), CHAR_MS * 2);
    return () => clearInterval(t);
  }, [done, text]);
  useEffect(() => { onTalking(!done && !quiet); return () => onTalking(false); }, [done, quiet]);
  return (
    <div className="of-typed" onClick={() => setN(text.length)}>
      <p className="of-said" aria-hidden>{text.slice(0, n)}<span>{text.slice(n)}</span></p>
      <div className="of-after" data-on={done || undefined}>{after}</div>
    </div>
  );
}

const ruling = (off: number) => off === 0 ? 'Exactly right.' : off <= 3 ? 'Near enough to stamp.' : off <= 7 ? 'Close.' : off <= 15 ? 'Right era, wrong queue.' : 'A long way out.';
function Ruling({ g }: { g: Game }) {
  const r = g.result!, first = g.round!.persona.name.split(' ')[0];
  return (
    <div className="of-ruling" role="status">
      <p className="of-said">{ruling(r.errorYears)}</p>
      <p>{first} left in <b>{r.originYear}</b>. You said <b>{r.guess}</b>{r.errorYears ? `, ${r.errorYears} ${r.errorYears === 1 ? 'year' : 'years'} out` : ''}.</p>
      <p className="of-score"><b>{r.score.total}</b> of 1000{r.score.total > g.previousBest && g.previousBest > 0 ? ', your best yet' : ''}</p>
      <p className="of-fine">{r.score.year} of {MAX.year} for the year, {r.score.thrift} of {MAX.thrift} for questions saved.</p>
      <button type="button" className="of-go" onClick={() => void game.next()}>Next traveller</button>
    </div>
  );
}

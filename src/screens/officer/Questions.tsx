import { MAX_ASKS, QUESTIONS_DEALT } from '../../../shared/types.ts';
import { answerTo, asksLeft, game, type Game } from './game.ts';

/** All ten at once. One already asked stays live: pressing it again replays the answer for nothing. */
export function Questions({ g }: { g: Game }) {
  const left = asksLeft(g), none = !g.answers.length;
  const list = g.round?.questions;
  return (
    <div className="of-panel of-ask">
      <header>
        <h2 tabIndex={-1}>{left ? 'Ask a question' : 'No questions left'}</h2>
        <button type="button" className="of-go" data-call={!left || undefined} disabled={none || !!g.waiting} onClick={() => game.date(true)}>Name the year</button>
      </header>
      <ul className="of-questions" aria-busy={!list}>
        {list ? list.map((q) => {
          const asked = !!answerTo(g, q.id);
          return (
            <li key={q.id}>
              <button type="button" data-asked={asked || undefined} aria-pressed={asked ? g.shown === q.id : undefined}
                aria-disabled={!!g.waiting || (!asked && !left) || undefined} onClick={() => void game.ask(q.id)}>
                <span>{q.text}</span>{asked && <small>Asked</small>}
              </button>
            </li>
          );
        }) : Array.from({ length: QUESTIONS_DEALT }, (_, i) => <li key={i}><span className="of-blank" /></li>)}
      </ul>
      <p className="of-hint">{none ? `You have ${MAX_ASKS} questions. Name the year whenever you are ready after the first.` : left ? 'Press an asked question to hear its answer again, free.' : 'Press any asked question to hear it again, then name the year.'}</p>
    </div>
  );
}

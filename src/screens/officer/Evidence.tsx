import type { DatedItem } from '../../../shared/types.ts';
import type { Game } from './game.ts';
import { along, DECADES } from './YearPicker.tsx';

const years = (i: DatedItem) => (i.eraStart === i.eraEnd ? `${i.eraStart}` : `${i.eraStart} to ${i.eraEnd}`);

/** Every answer against the years it could have come from, on one scale, with the truth and the guess ruled through them all. */
export function Evidence({ g }: { g: Game }) {
  const r = g.result!;
  return (
    <div className="of-panel of-evidence">
      <header>
        <h2 tabIndex={-1}>What gave it away</h2>
        <p className="of-key"><span data-k="truth">Left {r.originYear}</span>{r.errorYears > 0 && <span data-k="guess">You said {r.guess}</span>}</p>
      </header>
      {g.round!.persona.speculative && <p className="of-hint">This traveller is from a future nobody has seen, so some of their evidence is invented.</p>}
      <div className="of-rows" tabIndex={0} role="region" aria-label="Evidence, answer by answer">
        <div className="of-scale" aria-hidden><span />{<div>{DECADES.map((d) => <i key={d} style={{ left: `${along(d)}%` }}>{d}</i>)}</div>}</div>
        {r.answers.map(({ answer, items }) => (
          <details key={answer.questionId}>
            <summary>
              <span className="of-quote">{answer.text}</span>
              <span className="of-span">
                <span className="visually-hidden">{items.map((i) => (i.kind === 'rumour' ? 'a false memory' : years(i))).join(', ')}</span>
                {items.map((i) => <i key={i.entryId} data-kind={i.kind} style={{ left: `${along(i.eraStart)}%`, right: `${100 - along(i.eraEnd)}%` }} />)}
                <i data-k="truth" style={{ left: `${along(r.originYear)}%` }} />{r.errorYears > 0 && <i data-k="guess" style={{ left: `${along(r.guess)}%` }} />}
              </span>
            </summary>
            {items.map((i) => (
              <div key={i.entryId} className="of-item">
                <p><b>{i.kind === 'rumour' ? 'A false memory.' : i.speculative ? `Invented, ${years(i)}.` : `${years(i)}.`}</b> {i.actualVersion ?? i.text}</p>
                {i.sources.length > 0 && <p className="of-sources">{i.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.title}</a>)}</p>}
              </div>
            ))}
          </details>
        ))}
      </div>
    </div>
  );
}

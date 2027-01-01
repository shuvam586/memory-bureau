import { YEAR_MAX, YEAR_MIN } from '../../../shared/types.ts';
import { asksLeft, game, type Game } from './game.ts';

export const along = (year: number) => ((Math.max(YEAR_MIN, Math.min(YEAR_MAX, year)) - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 100;
export const DECADES = Array.from({ length: 10 }, (_, i) => YEAR_MIN + i * 10);

const MIDDLE = Math.round((YEAR_MIN + YEAR_MAX) / 2); // where the dial rests until it is touched

export function YearPicker({ g }: { g: Game }) {
  const { waiting } = g, year = g.year ?? MIDDLE, picked = g.year !== null;
  const nudge = (by: number) => game.setYear(Math.max(YEAR_MIN, Math.min(YEAR_MAX, year + by)));
  const step = (by: number, label: string) => (
    <button type="button" className="of-step" aria-label={label} disabled={year + Math.sign(by) < YEAR_MIN || year + Math.sign(by) > YEAR_MAX} onClick={() => nudge(by)}>{by > 0 ? '+' : '\u2212'}{Math.abs(by)}</button>
  );
  return (
    <form className="of-panel of-date" data-picked={picked || undefined} onSubmit={(e) => { e.preventDefault(); void game.guess(); }}>
      <header><h2 tabIndex={-1}>Which year did they leave?</h2></header>
      <div className="of-pick">
        {step(-10, 'Ten years earlier')}{step(-1, 'One year earlier')}
        <output htmlFor="of-dial">{picked ? year : '????'}</output>
        {step(1, 'One year later')}{step(10, 'Ten years later')}
      </div>
      <div className="of-dial">
        <svg viewBox="0 0 950 30" preserveAspectRatio="none" aria-hidden>{Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => <path key={i} d={`M${i * 10} 30V${i % 10 ? (i % 5 ? 20 : 14) : 4}`} />)}</svg>
        <input id="of-dial" type="range" aria-label="Year" min={YEAR_MIN} max={YEAR_MAX} value={year} aria-valuetext={picked ? undefined : 'No year picked yet'}
          onPointerUp={(e) => game.setYear(+e.currentTarget.value)} onChange={(e) => game.setYear(+e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); } /* there is only one guess: it takes the button */} />
        <div className="of-decades" aria-hidden>{DECADES.map((d) => <span key={d} style={{ left: `${along(d)}%` }}>{d}</span>)}</div>
      </div>
      <div className="of-acts">
        <button type="submit" className="of-go" aria-disabled={!!waiting || g.lost || !picked || undefined}>{waiting ? 'Checking the file' : picked ? `They left in ${year}` : 'Pick a year'}</button>
        <button type="button" className="of-link" aria-disabled={!!waiting || g.lost || undefined} onClick={() => game.date(false)}>{asksLeft(g) ? 'Ask more first' : 'Back to the questions'}</button>
      </div>
    </form>
  );
}

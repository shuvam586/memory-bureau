import { useMemo } from 'react';
import { Astrolabe, Button, CompassRose, MemoryGlyph, Panel } from '../../instruments/index.tsx';
import type { Minutes } from '../../../shared/types.ts';
import { setSettings } from '../../lib/settings.ts';
import { desk, type DeskView } from './desk.ts';
import { readHistory } from './history.ts';
import { mmss } from './clock.ts';

const TIMES: { m: Minutes; face: string; unit: string; name: string; note: string }[] = [
  { m: 1, face: '1', unit: 'minute', name: 'Express queue', note: 'Four or five questions. Think fast.' },
  { m: 2.5, face: '2½', unit: 'minutes', name: 'Ordinary queue', note: 'Room to doubt a few answers.' },
  { m: 5, face: '5', unit: 'minutes', name: 'Tea with the file', note: 'Cross-check everything.' },
];

export function Briefing({ v, extended }: { v: DeskView; extended: boolean }) {
  const past = useMemo(readHistory, []);
  const opening = v.pending?.kind === 'open';
  return (
    <div className="of-brief" data-past={past.rounds.length > 0 || undefined}>
      <div className="of-brief-sky" aria-hidden><Astrolabe spin /></div>
      <header className="of-brief-head">
        <p className="of-form">Form BTI-7, officer copy</p>
        <h1 tabIndex={-1}>Which year did they come from?</h1>
        <p className="of-lede">
          A traveller has crossed time, and the crossing has blurred their memory. Question them, work out their year,
          then decide whether the memory they are surest of ever happened.
        </p>
      </header>

      <ol className="of-how">
        <li>
          <span className="of-how-art" aria-hidden><CompassRose size={46} /></span>
          <h2>Find the year</h2>
          <p>Prices, gadgets and slang all give a year away. Answers fade after {extended ? 30 : 20} seconds, so anchor the best three.</p>
        </li>
        <li>
          <span className="of-how-art" aria-hidden><MemoryGlyph fictionScore={0} size={28} /><MemoryGlyph fictionScore={1} size={28} /></span>
          <h2>Bet on the memory</h2>
          <p>Every traveller swears to one thing. Some of those are real. Some are famous false memories that thousands of people share.</p>
        </li>
        <li>
          <span className="of-how-art" aria-hidden>
            <svg className="of-how-scale" viewBox="0 0 46 34" width="58"><path d="M5 29a18 18 0 0 1 36 0" /><path d="M10 29a13 13 0 0 1 26 0" className="of-thin" /><path d="M23 29 31 12" className="of-needle" /><circle cx="23" cy="29" r="3" /></svg>
          </span>
          <h2>Admit your doubts</h2>
          <p>Say how sure you are. Certain and wrong earns nothing. An honest &ldquo;about 60%&rdquo; always earns something.</p>
        </li>
      </ol>

      <div className="of-brief-right">
      <form className="of-desk" onSubmit={(e) => { e.preventDefault(); void desk.open(); }}>
        <Panel>
        <fieldset className="of-times">
          <legend>How long is the interview?</legend>
          {TIMES.map((t) => (
            <label key={t.m} className="of-time">
              <input type="radio" name="minutes" value={t.m} checked={v.minutes === t.m} onChange={() => desk.setMinutes(t.m)} />
              <span className="of-time-card">
                <span className="of-time-face"><b>{t.face}</b> {t.unit}</span>
                <span className="of-time-text">
                  <span className="of-time-name">{t.name}</span>
                  <span className="of-time-note">{extended ? `Extended to ${mmss(t.m * 90_000)}.` : t.note}</span>
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="of-check">
          <input type="checkbox" checked={extended} onChange={(e) => setSettings({ extendedTime: e.target.checked })} />
          <span>Extended time: half as long again on the clock, and clues fade more slowly</span>
        </label>
        <div className="of-acts">
          <Button kind="primary" type="submit" aria-disabled={opening}>{opening ? 'Fetching a file…' : 'Call the next traveller'}</Button>
          <span className="of-aside">The clock does not start yet.</span>
        </div>
        {v.error && <p className="of-error" role="alert">{v.error}</p>}
        </Panel>
      </form>

      {past.rounds.length > 0 && (
        <aside className="of-past" aria-labelledby="of-past-h">
          <h2 id="of-past-h">Your service record</h2>
          <p className="of-best"><b>{past.best}</b> best score, of 1000</p>
          <table>
            <thead><tr><th scope="col">Case</th><th scope="col">Year</th><th scope="col">Points</th></tr></thead>
            <tbody>
              {past.rounds.map((r) => (
                <tr key={r.id}><td>{r.caseNo.split('/').pop()}</td><td>{r.off === 0 ? 'exact' : `off by ${r.off}`}</td><td>{r.total}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="of-aside">Kept in this browser only.</p>
        </aside>
      )}
      </div>
    </div>
  );
}

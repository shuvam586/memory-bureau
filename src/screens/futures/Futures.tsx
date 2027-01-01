import { useEffect, useMemo } from 'react';
import { Button } from '../../instruments/index.tsx';
import { go, useRoute } from '../../lib/router.ts';
import { rangeWords } from '../atlas/stats.ts';
import { useNodes } from '../atlas/useNodes.ts';
import { FutureArt } from './art.tsx';
import { MIN_SAMPLE, readBoth, type Reading } from './reading.ts';
import { FUTURE_IDS, SCENARIOS } from './scenarios.ts';
import './futures.css';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const splitWords = (v: number) => (v < 0.15 ? 'no real sign of two camps' : v < 0.6 ? 'a partial split' : 'two clear camps');
const memories = (n: number) => `${n} ${n === 1 ? 'memory' : 'memories'}`;

function ReadingCard({ r, title, demo, basis }: { r: Reading; title: string; demo: boolean; basis: string }) {
  return <section className={`fu-read${demo ? ' fu-read--demo' : ''}`} aria-label={title}>
    <p className="fu-read-k">{title}</p>
    {!r.enough || !r.closeness || !r.closest ? <>
      <h3>Too few to say</h3>
      <p>{r.n === 0 ? 'No player has filed a memory yet.' : `${memories(r.n)} on file so far.`} The Bureau wants at least {MIN_SAMPLE} before it says anything out loud.</p>
    </> : <>
      <h3>{r.drawWith ? `Between ${SCENARIOS[r.closest].name} and ${SCENARIOS[r.drawWith].name}` : SCENARIOS[r.closest].name}</h3>
      <ul className="fu-bars">{FUTURE_IDS.map((id) => <li key={id} className={id === r.closest || id === r.drawWith ? 'is-top' : ''}>
        <span>{SCENARIOS[id].name}</span><i aria-hidden><b style={{ width: pct(r.closeness![id]) }} /></i><span>{pct(r.closeness![id])} alike</span>
      </li>)}</ul>
    </>}
    {r.n > 0 && <dl>
      <div><dt>Average miss</dt><dd>{Math.round(r.meanMiss * 100)} points</dd></div>
      <div><dt>Sure, and wrong</dt><dd>{pct(r.confidentWrong)}</dd></div>
      <div><dt>Split into camps</dt><dd>{r.enough ? <>{Math.round(r.split * 100)} of 100<small>{splitWords(r.split)}</small></> : 'too few to say'}</dd></div>
    </dl>}
    <p className="fu-soft">{basis}</p>
  </section>;
}

export default function Futures() {
  const { params } = useRoute(), want = params.get('s');
  const { data, error, refresh } = useNodes();
  const both = useMemo(() => data && readBoth(data.nodes), [data]);
  useEffect(() => { if (want) document.getElementById(`fu-${want}`)?.scrollIntoView({ block: 'start' }); }, [want]);
  const jump = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ block: 'start', behavior: document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  };
  return <div className="fu-page">
    <header className="fu-head">
      <h1>Three futures for 2035</h1>
      <p>The Bureau does not predict. It files possibilities and waits to see which one turns up. Each of these is a shape the Memory Atlas could take, depending on what we choose between now and then.</p>
      <nav aria-label="On this page">
        {FUTURE_IDS.map((id) => <button key={id} type="button" onClick={() => jump(`fu-${id}`)}>{SCENARIOS[id].name}</button>)}
        <button type="button" onClick={() => jump('fu-now')}>Which one are we in?</button>
      </nav>
    </header>
    {FUTURE_IDS.map((id, i) => { const s = SCENARIOS[id]; return <article key={id} id={`fu-${id}`} tabIndex={-1} className={`fu-plate fu-plate--${id}${i % 2 ? ' is-flipped' : ''}`} aria-labelledby={`fu-h-${id}`}>
      <figure><FutureArt which={id} /><figcaption>An illustration, not data. {s.atlas}</figcaption></figure>
      <div className="fu-text">
        <p className="fu-tone">{s.tone}</p>
        <h2 id={`fu-h-${id}`}>{s.name}</h2>
        <p className="fu-line">{s.line}</p>
        <h3>What 2035 feels like</h3>
        {s.feels.map((p) => <p key={p}>{p}</p>)}
        <h3>Choices that lead here</h3>
        <ul>{s.choices.map((c) => <li key={c}>{c}</li>)}</ul>
      </div>
    </article>; })}
    <section className="fu-now" id="fu-now" tabIndex={-1} aria-labelledby="fu-now-h">
      <h2 id="fu-now-h">Which future does the Atlas look closest to?</h2>
      <p className="fu-intro">A rough comparison, worked out in your browser from the latest memories. It describes people playing a game, not the world.</p>
      {!data || !both ? (error ? <div role="alert" className="fu-err"><p>{error}</p><Button onClick={refresh}>Try again</Button></div> : <p role="status">Taking a reading...</p>)
        : <><div className="fu-reads">
          <ReadingCard r={both.players} title="What players have filed" demo={false} basis={both.players.n ? `${memories(both.players.n)} filed by players. Demo entries are left out.` : 'Demo entries are left out of this reading.'} />
          {both.demo > 0 && <ReadingCard r={both.withDemo} title="With demo entries added" demo basis={`${memories(both.withDemo.n)}, ${both.demo} of them written by the Bureau to show all three shapes. This demonstrates the method. It is not evidence about anyone.`} />}
        </div>
        {data.nodes.length > 0 && <p className="fu-soft">Read from {data.total > data.nodes.length ? `the latest ${data.nodes.length} of ${memories(data.total)}` : `all ${memories(data.nodes.length)} on file`}, {rangeWords(data.from, data.to)}.{error && ' The last refresh failed, so this may be a little old.'}</p>}</>}
      <details><summary>How this is worked out</summary>
        <p>Three numbers describe the map. <b>Average miss</b> is the gap between what players believed and what was so. <b>Sure, and wrong</b> is the share who were at least 75% sure and more than 50 points off. <b>Split into camps</b> asks whether players judged the same kind of claim in two opposite, tightly grouped ways.</p>
        <p>The camps are looked for separately among real, partly true and fictional claims. Facts and stories always sit at opposite ends of the map, so they would look like two groups even if everyone agreed. A kind of claim needs 8 memories to count. Its two camps must be at least 40 points apart, and at least 4.5 times further apart than they are wide.</p>
        <p>Each future has a typical set of these numbers. “Alike” is how near the map is to that set. The Calibrated Commons: miss 15, wrong 0%, split 0. The Soft Edit: miss 65, wrong 60%, split 0. Two Pasts: miss 45, wrong 40%, split 90. We chose those by judgement. If two futures are nearly level, we name both.</p>
      </details>
      <div className="fu-go"><Button onClick={() => go('atlas')}>See the map itself</Button><Button kind="primary" onClick={() => go('traveller')}>Add a memory of your own</Button></div>
    </section>
  </div>;
}

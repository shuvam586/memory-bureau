import { useEffect, useState } from 'react';
import { CATEGORIES, CATEGORY_LABEL, type Category, type LibraryHit, type LibraryResponse, type SearchMode } from '../../../shared/types.ts';
import { Button, CategoryIcon, MemoryGlyph, Stamp } from '../../instruments/index.tsx';
import { api } from '../../lib/api.ts';
import { useRoute } from '../../lib/router.ts';
import './library.css';

const MODES: { id: SearchMode; name: string; note: string }[] = [
  { id: 'meaning', name: 'Meaning', note: 'Finds the idea, even in other words.' },
  { id: 'fuzzy', name: 'Fuzzy', note: 'Forgives spelling.' },
  { id: 'keyword', name: 'Keyword', note: 'The exact words, no imagination.' },
];
const PAGE = 20;
const ENGINE = { atlas: 'Atlas Search', local: 'local matching on this server', browse: 'the open shelves' };

export default function Library() {
  const { params } = useRoute();
  const [q, setQ] = useState(params.get('q')?.slice(0, 120) ?? '');
  const [mode, setMode] = useState<SearchMode>('meaning');
  const [type, setType] = useState<'' | 'record' | 'rumour'>('');
  const [category, setCategory] = useState<Category | ''>('');
  const [res, setRes] = useState<LibraryResponse | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const [again, setAgain] = useState(0);
  const query = q.trim();

  useEffect(() => {
    const stop = new AbortController();
    setBusy(true);
    const t = setTimeout(() => {
      api.library({ q: query || undefined, mode: query ? mode : undefined, type: type || undefined, category: category || undefined }, stop.signal).then(
        (r) => { setRes(r); setError(''); setBusy(false); setShown(PAGE); },
        (e: Error) => { if (stop.signal.aborted) return; setError(e.message); setBusy(false); },
      );
    }, query ? 280 : 0);
    return () => { clearTimeout(t); stop.abort(); };
  }, [query, mode, type, category, again]);

  const browsing = res?.engine === 'browse';
  const hits = res?.hits ?? [];
  const summary = !res ? '' : res.status === 'searchFailed' ? '' : hits.length === 0 ? '' : browsing
    ? `${res.total} ${res.total === 1 ? 'entry' : 'entries'} on the shelves.`
    : `${res.total} found by ${ENGINE[res.engine]}, best match first.`;
  const clear = () => { setQ(''); setType(''); setCategory(''); };

  return (
    <div className="sh-page sh-lib">
      <header>
        <h1>Sources Library</h1>
        <p className="sh-lede">Everything the game claims, and where it got it. Rumours are kept here too. We are fond of them, and we label them.</p>
      </header>
      <form className="sh-lib-desk" role="search" onSubmit={(e) => { e.preventDefault(); setAgain((n) => n + 1); }}>
        <div className="sh-lib-q">
          <label htmlFor="sh-q">Search the archive</label>
          <input id="sh-q" type="search" value={q} maxLength={120} autoComplete="off" placeholder="Try: monocle, trunk call, Pluto" onChange={(e) => setQ(e.target.value)} />
        </div>
        <fieldset className="sh-lib-mode">
          <legend>Match by</legend>
          <div>{MODES.map((m) => (
            <label key={m.id}><input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} /><span>{m.name}</span></label>
          ))}</div>
          <small>{MODES.find((m) => m.id === mode)!.note}</small>
        </fieldset>
        <div>
          <label htmlFor="sh-type">Kind</label>
          <select id="sh-type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="">Records and rumours</option><option value="record">Records only</option><option value="rumour">Rumours only</option>
          </select>
        </div>
        <div>
          <label htmlFor="sh-cat">Drawer</label>
          <select id="sh-cat" value={category} onChange={(e) => setCategory(e.target.value as Category | '')}>
            <option value="">All four drawers</option>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </div>
      </form>

      <p className="sh-lib-sum" role="status">{busy && res ? 'Looking.' : summary}</p>
      {error && <div className="sh-error" role="alert"><p>{error}</p><Button onClick={() => setAgain((n) => n + 1)}>Try again</Button></div>}
      {!error && res?.status === 'searchFailed' && <p className="sh-lib-fail" role="alert"><b>Search is out of order.</b> {res.message ?? 'These are the shelves as they stand, not search results.'}</p>}
      {!error && res && hits.length === 0 && (
        <div className="sh-lib-none"><h2>Nothing filed under that</h2>
          <p>{query ? `The archive has no match for "${query}" with these filters. Try fewer words, match by meaning, or open every drawer.` : 'No entry fits these filters.'}</p>
          <Button onClick={clear}>Clear the search</Button></div>
      )}
      {!error && hits.length > 0 && (
        <>
          <ul className="sh-lib-list" data-busy={busy || undefined}>{hits.slice(0, shown).map((h) => <Card key={h.entry.id} hit={h} />)}</ul>
          {hits.length > shown && <p className="sh-lib-more"><Button onClick={() => setShown(shown + PAGE)}>Open the next drawer</Button><span>Showing {shown} of {hits.length}</span></p>}
        </>
      )}
      {!res && !error && <p className="sh-lib-none">Opening the cabinet.</p>}
    </div>
  );
}

function Card({ hit: { entry: e, score } }: { hit: LibraryHit }) {
  const rumour = e.type === 'rumour';
  const fiction = rumour ? e.fictionScore : 0;
  const label = rumour ? (fiction > 0.75 ? 'Fiction' : 'Partly true') : e.speculative ? 'Speculative' : 'Record';
  const era = rumour ? e.eraTag : e.eraStart === e.eraEnd ? `${e.eraStart}` : `${e.eraStart} to ${e.eraEnd}`;
  return (
    <li className="sh-doc" data-kind={rumour ? 'rumour' : 'record'}>
      <div className="sh-doc-top">
        <span className="sh-doc-cat"><CategoryIcon category={e.category} size={26} />{CATEGORY_LABEL[e.category]}, {era}</span>
        <Stamp tone={rumour ? 'vermilion' : !rumour && e.speculative ? 'ink' : 'violet'} rotate={2}>{label}</Stamp>
      </div>
      {rumour && <p className="sh-doc-k">The story people tell</p>}
      <h2>{e.text}</h2>
      {rumour && <div className="sh-doc-true"><p className="sh-doc-k"><MemoryGlyph fictionScore={fiction} />What is actually so</p><p>{e.actualVersion}</p></div>}
      {!rumour && e.speculative && <p>Written for this game. It has not happened, as far as we can tell from here.</p>}
      {e.sources.length > 0 && (
        <ul className="sh-src">{e.sources.map((s) => (
          <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<span className="visually-hidden"> (opens in a new tab)</span></a></li>
        ))}</ul>
      )}
      {score !== null && <p className="sh-doc-score">Relevance {score.toFixed(2)}</p>}
    </li>
  );
}

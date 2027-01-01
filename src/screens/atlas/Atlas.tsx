import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, CATEGORY_LABEL, FEELINGS } from '../../../shared/types.ts';
import { Button, Panel } from '../../instruments/index.tsx';
import { go, useRoute } from '../../lib/router.ts';
import { useSettings } from '../../lib/settings.ts';
import { FuturesTabs } from '../futures/FuturesTabs.tsx';
import { Chart } from './Chart.tsx';
import { Detail, useDetail } from './Detail.tsx';
import { Glyph } from './Glyph.tsx';
import { DECADES, FEELING_WORD, isFiltered, NO_FILTERS, passes, rangeWords, statsOf, type Filters } from './stats.ts';
import { Table } from './Table.tsx';
import { useNodes } from './useNodes.ts';
import './atlas.css';

const num = (n: number) => n.toLocaleString('en-GB');
const decadeOptions = DECADES.map((d) => [d, `${d}s`] as [number, string]);

function Select<K extends keyof Filters>({ label, k, f, set, options }: { label: string; k: K; f: Filters; set: (f: Filters) => void; options: [Filters[K], string][] }) {
  return <label className="at-field">{label}<select value={String(f[k])} onChange={(e) => {
    const v = options.find(([o]) => String(o) === e.target.value)![0], next = { ...f, [k]: v };
    if (next.from > next.to) { if (k === 'from') next.to = next.from; else next.from = next.to; }
    set(next);
  }}>{options.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}</select></label>;
}

function Key() {
  return <Panel title="How to read it" className="at-key">
    <p>Each mark is one finished round. The dashed brass line is where belief matches truth. The further a mark sits from it, the further off the player was. The two hatched corners are the Mandela zone: sure of a story, or doubtful of a fact.</p>
    <ul className="at-keys">
      <li><Glyph score={0} shape="real" />Real</li><li><Glyph score={0.5} shape="partial" />Partly true</li><li><Glyph score={1} shape="fiction" />Fiction</li>
      <li><Glyph score={0} shape="real" demo /><Glyph score={1} shape="fiction" demo />Dashed: demo, not a player</li>
    </ul>
    <p className="at-key-h">The glow is how it felt</p>
    <ul className="at-keys">{FEELINGS.map((q) => <li key={q}><svg aria-hidden width="26" height="26"><circle cx="13" cy="13" r="12" fill={`var(--feel-${q})`} opacity=".5" /><circle cx="13" cy="13" r="5" fill={`var(--feel-${q})`} /></svg>{FEELING_WORD[q]}</li>)}</ul>
  </Panel>;
}

export default function Atlas() {
  const { params } = useRoute(), selected = params.get('node');
  const { atlasUnlocked } = useSettings();
  const { data, error, updatedAt, fresh, refresh } = useNodes();
  const [f, setF] = useState<Filters>(NO_FILTERS), [moon, setMoon] = useState(false), [list, setList] = useState(false), [tray, setTray] = useState(false);
  // A node named in the address on arrival gets the landing pulse.
  const [landed] = useState(selected);
  const { state, retry } = useDetail(selected);
  const root = useRef<HTMLDivElement>(null);

  const extra = state?.detail?.node ?? null;
  const all = useMemo(() => {
    const nodes = data?.nodes ?? [];
    return data && extra && !nodes.some((n) => n.id === extra.id) ? [...nodes, extra] : nodes;
  }, [data, extra]);
  const matching = useMemo(() => all.filter(passes(f)), [all, f]);
  const open = useMemo(() => all.find((n) => n.id === selected) ?? null, [all, selected]);
  const outside = !!open && !passes(f)(open);
  const shown = useMemo(() => (outside && open ? [...matching, open] : matching), [matching, outside, open]);
  const stats = useMemo(() => statsOf(matching), [matching]);

  const onOpen = useCallback((id: string) => go('atlas', { node: id }), []);
  const close = useCallback(() => {
    const id = selected;
    go('atlas');
    if (id) setTimeout(() => root.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"],[data-row="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }), 30);
  }, [selected]);
  useEffect(() => {
    if (!selected) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [selected, close]);

  // On a phone the file opens as a sheet over the lower half, so bring the mark into the part still showing.
  const ready = !!open;
  useEffect(() => {
    if (!selected || !ready || !matchMedia('(max-width: 820px)').matches) return;
    const el = root.current?.querySelector(`[data-id="${CSS.escape(selected)}"]`);
    if (el) window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight * 0.26, behavior: document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'smooth' });
  }, [selected, ready]);

  const clear = () => setF(NO_FILTERS);
  const time = updatedAt && new Date(updatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const demoCount = data?.nodes.filter((n) => n.isDemo).length ?? 0;
  const message = !data ? (error
    ? <div role="alert"><h2>The map did not arrive</h2><p>{error}</p><Button onClick={refresh}>Try again</Button></div>
    : <p role="status">Unrolling the map...</p>)
    : !all.length ? <div><h2>Nothing on file yet</h2><p>Finish a round as a traveller and yours will be the first mark on the map.</p><Button kind="primary" onClick={() => go('traveller')}>Make a crossing</Button></div>
    : !shown.length ? <div role="status"><h2>No memories match</h2><p>Nobody has filed one like that yet. History is patchy.</p><Button onClick={clear}>Clear filters</Button></div> : null;

  return <div className={`at-page${selected ? ' has-detail' : ''}`} ref={root}>
    <div className="at-top">
      <div className="at-side">
        <h1>The Memory Atlas</h1>
        <div className="at-controls">
          <p className="at-lede">Every finished Traveller round leaves a mark here: what the claim really was, against what the player believed.</p>
          <fieldset className={`at-filters${tray ? ' is-open' : ''}`} id="at-filters">
            <legend className="at-sr">Filter memories</legend>
            <div className="at-wide"><Select label="Filed by" k="who" f={f} set={setF} options={[['all', 'Players and demo'], ['player', 'Players only'], ['demo', 'Demo only']]} /></div>
            <Select label="Round" k="mode" f={f} set={setF} options={[['all', 'Both kinds'], ['officer', 'Officer'], ['traveller', 'Traveller']]} />
            <Select label="About" k="category" f={f} set={setF} options={[['all', 'Everything'], ...CATEGORIES.map((c) => [c, CATEGORY_LABEL[c]] as [Filters['category'], string])]} />
            <Select label="Travellers from the" k="from" f={f} set={setF} options={decadeOptions} />
            <Select label="to the" k="to" f={f} set={setF} options={decadeOptions} />
          </fieldset>
          <div className="at-count" role="status">
            {data && <p><b>{num(matching.length)}</b> of {num(all.length)} memories shown.{isFiltered(f) && <> <button type="button" className="at-link" onClick={clear}>Clear filters</button></>}</p>}
          </div>
          <div className="at-views">
            <button type="button" className="at-moon-btn" aria-pressed={moon} onClick={() => { setMoon(!moon); setList(false); }}>
              <svg aria-hidden width="34" height="34" viewBox="0 0 34 34"><defs><clipPath id="at-mb"><circle cx="17" cy="17" r="13" /></clipPath></defs><circle cx="17" cy="17" r="16" className="at-mb-rim" /><circle cx="17" cy="17" r="13" className="at-mb-lit" /><g clipPath="url(#at-mb)"><circle cx="17" cy="17" r="13.5" className="at-mb-dark" /></g></svg>
              Full Moon
            </button>
            <button type="button" className="at-list-btn" aria-pressed={list} onClick={() => setList(!list)}>View as a list</button>
            <button type="button" className="at-list-btn at-tray-btn" aria-expanded={tray} aria-controls="at-filters" onClick={() => setTray(!tray)}>Filters</button>
          </div>
        </div>
        {selected && <Detail state={state} known={open} outside={outside} onClose={close} onRetry={retry} />}
      </div>

      <div className="at-map">
        {list && !message ? <Table nodes={shown} selected={selected} onOpen={onOpen} />
          : <Chart all={all} shown={shown} selected={selected} landing={!!landed && landed === selected} fresh={fresh} moon={moon} unlocked={atlasUnlocked} onOpen={onOpen}>{message}</Chart>}
        {data && all.length > 0 && <div className="at-caption">
          <p>{data.total > data.nodes.length ? `The latest ${num(data.nodes.length)} of ${num(data.total)} memories` : `All ${num(data.nodes.length)} memories on file`}, {rangeWords(data.from, data.to)}. {demoCount ? `${num(demoCount)} are demo entries written by the Bureau.` : 'None are demo entries.'}
            {!list && ' Crowded marks are nudged sideways so you can see them. Their height is exact.'}
            {!list && moon && ' Under the full moon, brighter ground means more memories. The lines only trace the shape. They do not mean two memories are related.'}</p>
          {error ? <p className="at-stale" role="alert">The last refresh failed. This is the map as of {time}. <button type="button" className="at-link" onClick={refresh}>Try again</button></p>
            : <p>Updated {time}. Checks for new memories every 15 seconds.</p>}
        </div>}
      </div>
    </div>

    <div className="at-below">
      {atlasUnlocked ? <Key /> : <Panel title="The key is locked away" className="at-key at-key--locked">
        <p>Circles, diamonds, and two corners nobody likes to discuss. The Bureau hands over the key once you have finished a crossing of your own.</p>
        <Button kind="primary" onClick={() => go('traveller')}>Make a crossing</Button>
      </Panel>}
      <Panel title="What the map says" className="at-stats">
        {stats.n ? <>
          <dl>
            <div><dt>Average miss</dt><dd><b>{Math.round(stats.meanMiss! * 100)}</b> points</dd><dd className="at-gloss">The gap between belief and truth. 0 is perfect. Always shrugging gets you about 50.</dd></div>
            <div><dt>Sure, and wrong</dt><dd><b>{Math.round(stats.confidentWrongShare! * 100)}%</b> or {num(stats.confidentWrong)} of {num(stats.n)}</dd><dd className="at-gloss">At least 75% sure, and more than 50 points from the truth.</dd></div>
          </dl>
          <p className="at-basis">Based on the {num(stats.n)} {stats.n === 1 ? 'memory' : 'memories'} that match your filters, {rangeWords(stats.from, stats.to)}. {stats.demo === 0 ? 'None are demo entries.' : stats.demo === stats.n ? 'All are demo entries, so this says nothing about real players yet.' : `${num(stats.demo)} of them are demo entries.`}</p>
        </> : <p>{data ? 'Nothing to measure in this view.' : 'Waiting for the map.'}</p>}
      </Panel>
      <FuturesTabs />
    </div>
  </div>;
}

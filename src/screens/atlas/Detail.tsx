import { useEffect, useRef, useState } from 'react';
import { CATEGORY_LABEL, type AtlasNode, type NodeDetail } from '../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { Button, Panel, Stamp } from '../../instruments/index.tsx';
import { shapeOf } from './geometry.ts';
import { Glyph } from './Glyph.tsx';
import { beliefWords, dateWords, FEELING_WORD, missWords, truthWords } from './stats.ts';

interface State { id: string; detail?: NodeDetail; error?: string }
/** Loads one node. Its node also lets the chart show a shared link that has left the latest 500. */
export function useDetail(id: string | null) {
  const [s, set] = useState<State | null>(null), [attempt, retry] = useState(0);
  useEffect(() => {
    if (!id) { set(null); return; }
    let on = true;
    set({ id });
    api.node(id).then((detail) => on && set({ id, detail }), (e: Error) => on && set({ id, error: e.message }));
    return () => { on = false; };
  }, [id, attempt]);
  return { state: s?.id === id ? s : null, retry: () => retry((n) => n + 1) };
}

export function Detail({ state, known, outside, onClose, onRetry }: { state: State | null; known: AtlasNode | null; outside: boolean; onClose: () => void; onRetry: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [copied, setCopied] = useState('');
  const d = state?.detail, n = d?.node ?? known, id = state?.id;
  useEffect(() => { setCopied(''); if (ref.current) { ref.current.scrollTop = 0; ref.current.focus({ preventScroll: true }); } }, [id]);
  const share = async () => {
    try { await navigator.clipboard.writeText(location.href); setCopied('Link copied. Hand it to a friend with opinions.'); }
    catch { setCopied('Your browser would not copy it. The address bar has the same link.'); }
  };
  return <div className="at-detail" ref={ref} tabIndex={-1} role="region" aria-label="Memory file">
    <button type="button" className="at-close" onClick={onClose} aria-label="Close this memory file"><svg aria-hidden width="16" height="16" viewBox="0 0 16 16"><path d="M2 2L14 14M14 2L2 14" /></svg></button>
    <Panel className="at-detail-panel">
      <div className="at-detail-head">
        {n && <Glyph score={n.fictionScore} shape={shapeOf(n.fictionScore)} demo={n.isDemo} feeling={n.feeling} size={40} />}
        <h2>Memory file</h2>
        {n?.isDemo && <Stamp tone="violet">Demo</Stamp>}
      </div>
      {n?.isDemo && <p className="at-note">Written by the Bureau to show how the map works. No player filed this.</p>}
      {outside && <p className="at-note">Outside your current filters. Shown because you opened it.</p>}
      {state?.error && <div role="alert" className="at-fail"><p>{state.error}</p><Button onClick={onRetry}>Try again</Button></div>}
      {!d && !state?.error && <p role="status">Fetching the file...</p>}
      {d && <>
        <p className="at-role">{d.personaRole} said:</p>
        <blockquote>{d.claimText}</blockquote>
      </>}
      {n && <dl>
        <div><dt>The claim was</dt><dd>{truthWords(n.fictionScore)}</dd></div>
        <div><dt>The player was</dt><dd>{beliefWords(n.belief)}</dd></div>
        <div><dt>Result</dt><dd>{missWords(n)}</dd></div>
      </dl>}
      {d && <div className="at-actually"><h3>What is actually so</h3><p>{d.actually}</p></div>}
      {n && <p className="at-meta">
        {CATEGORY_LABEL[n.category]}. Traveller from {n.originYear}. {n.mode === 'officer' ? 'Officer' : 'Traveller'} round, felt {FEELING_WORD[n.feeling].toLowerCase()}.
        {n.eraErrorYears !== null && ` Year guess ${n.eraErrorYears === 0 ? 'exactly right' : `${n.eraErrorYears} ${n.eraErrorYears === 1 ? 'year' : 'years'} out`}.`} {n.isDemo ? 'Dated' : 'Filed'} {dateWords(n.createdAt)}.
      </p>}
      {d && <div className="at-sources"><h3>Sources</h3>
        {d.sources.length ? <ul>{d.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a><p>{s.snippet}</p></li>)}</ul>
          : <p>None. This item is labelled speculative fiction, so there is nothing to cite yet.</p>}
      </div>}
      <div className="at-actions"><Button onClick={share}>Copy link</Button><Button kind="quiet" onClick={onClose}>Back to the map</Button></div>
      <p role="status" className="at-note">{copied}</p>
    </Panel>
  </div>;
}

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button, CategoryDial, EraCompass, Gauge, Lens, RiddleBox } from '../../instruments/index.tsx';
import { CATEGORIES, type Category, type QuestionEntry } from '../../../shared/types.ts';
import { mmss, useClock } from './clock.ts';
import { ClueTicket, composed, quoted } from './ClueTicket.tsx';
import { desk, type DeskView } from './desk.ts';
import { anchorsUsed, MAX_ANCHORS } from './machine.ts';

const MAX_Q = 160;
const KEYS_OFF = 'bti.officer.keysOff';
type Tab = 'ask' | 'clues' | 'year';

export function Interview({ v, onAbandon }: { v: DeskView; onAbandon: () => void }) {
  const r = v.round!;
  const busy = v.pending !== null;
  const anchorsLeft = MAX_ANCHORS - anchorsUsed(v);
  const [tab, setTab] = useState<Tab>('ask');
  const [keysOpen, setKeysOpen] = useState(false);
  const [keysOn, setKeysOn] = useState(() => { try { return localStorage.getItem(KEYS_OFF) !== '1'; } catch { return true; } });
  const root = useRef<HTMLDivElement>(null);
  const live = v.clues.filter((c) => !c.faded).length;

  // A new answer. On a phone, bring the clue tray forward: the ticket has already started to fade.
  const count = v.clues.length;
  const seen = useRef(count);
  useEffect(() => {
    if (count > seen.current) {
      if (matchMedia('(max-width: 760px)').matches) { setTab('clues'); scrollTo({ top: 0 }); }
      root.current?.querySelector('.of-tray')?.scrollTo({ top: 0 });
    }
    seen.current = count;
  }, [count]);

  useEffect(() => {
    if (!keysOn) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
      if (t.matches?.('textarea, select, [contenteditable], input:not([type=range])')) return;
      const el = root.current!;
      const focusIn = (sel: string, where: Tab) => {
        flushSync(() => setTab(where)); // on a phone the target may sit behind another tab
        el.querySelector(sel)?.querySelector<HTMLElement>('input, [tabindex="0"], button')?.focus();
      };
      const fresh = [...desk.state.clues].reverse();
      const k = e.key.toLowerCase();
      if (/^[1-4]$/.test(k)) focusIn(`[data-dial="${CATEGORIES[+k - 1]}"]`, 'ask');
      else if (k === 'q') focusIn('.of-ask', 'ask');
      else if (k === 'y') focusIn('.of-year', 'year');
      else if (k === 'a') { const c = fresh.find((x) => !x.faded && !x.anchored); if (c) desk.anchor(c.clue.id); }
      else if (k === 'x') { const c = fresh.find((x) => !x.faded && !x.cross); if (c) void desk.crossCheck(c.clue.id); }
      else if (k === 'b') void desk.hint();
      else if (k === '?') setKeysOpen((o) => !o);
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [keysOn]);
  const switchKeys = (on: boolean) => { setKeysOn(on); try { localStorage.setItem(KEYS_OFF, on ? '0' : '1'); } catch { /* private mode */ } };

  return (
    <div className="of-int" ref={root} data-tab={tab}>
      <header className="of-bar">
        <div className="of-bar-case">
          <h1 tabIndex={-1}>{r.persona.name}</h1>
          <p>Swears: {quoted(r.claimText)}</p>
        </div>
        <Timer charge={v.charge} waiting={busy} />
        <Button kind="primary" aria-disabled={busy} onClick={() => void desk.close()}>
          {v.pending?.kind === 'close' ? 'Closing…' : <>End interview</>}
        </Button>
      </header>
      <nav className="of-tabs" aria-label="Interview sections">
        {([['ask', 'Ask'], ['clues', `Clues (${live})`], ['year', v.eraSet ? `Year ${v.era}` : 'Year']] as const).map(([t, label]) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); scrollTo({ top: 0 }); }}>{label}</button>
        ))}
      </nav>

      <div className="of-cols">
        <div className="of-left">
          <Instruments personaId={r.persona.id} name={r.persona.name} durationMs={r.durationMs} />
          <section className="of-clues" aria-labelledby="of-clues-h">
            <div className="of-row-head">
              <h2 id="of-clues-h">Clues</h2>
              <p><Pins left={anchorsLeft} /> {anchorsLeft} of {MAX_ANCHORS} anchors left. Once placed, an anchor stays.</p>
            </div>
            <div className="of-tray">
              {count === 0 ? (
                <div className="of-empty"><p>No answers yet.</p><p>Turn a dial and ask. Each answer lands here, then fades in {desk.fadeMs / 1000} seconds unless you anchor it.</p></div>
              ) : (
                <ol className="of-clue-list" reversed>
                  {v.clues.map((c, i) => (
                    <ClueTicket key={c.clue.id} held={c} no={i + 1} anchorsLeft={anchorsLeft} busy={busy}
                      checking={v.pending?.kind === 'cross' && v.pending.clueId === c.clue.id} />
                  )).reverse()}
                </ol>
              )}
            </div>
          </section>
          <section className="of-betal" aria-label="Betal, the Archivist">
            <RiddleBox awake={v.riddle !== null || v.pending?.kind === 'hint'}>
              <div className="of-betal-in">
                <div role="status">
                  {v.riddle
                    ? <><p className="of-riddle">{v.riddle.text}</p><p className="of-by">{composed(v.riddle.composedBy)}. A riddle, not a ruling.</p></>
                    : <p className="of-riddle-idle">Betal keeps the archive, and hints at the year only in riddles.</p>}
                </div>
                <Button aria-disabled={busy} onClick={() => void desk.hint()}>
                  {v.pending?.kind === 'hint' ? 'Thinking…' : <>{v.riddle ? 'Another' : 'Ask Betal'} <span className="of-cost">10 s</span></>}
                </Button>
              </div>
            </RiddleBox>
          </section>
        </div>

        <div className="of-right">
          <Ask v={v} busy={busy} />
          <section className="of-year" aria-labelledby="of-year-h">
            <div className="of-row-head">
              <h2 id="of-year-h">Your year</h2>
              <p>Drag the needle or use the buttons. The shaded wedge is what the papers claim, {r.papersStart} to {r.papersEnd}. You can still change your mind at the verdict.</p>
            </div>
            <EraCompass value={v.era} papers={[r.papersStart, r.papersEnd]} onChange={(year) => desk.dispatch({ type: 'era', year })} />
          </section>
        </div>
      </div>

      <footer className="of-int-foot">
        <button type="button" className="of-link" aria-expanded={keysOpen} aria-controls="of-keys" onClick={() => setKeysOpen(!keysOpen)}>Keyboard shortcuts</button>
        <button type="button" className="of-link" onClick={onAbandon}>Abandon case</button>
        <div id="of-keys" className="of-keys" hidden={!keysOpen}>
          <dl>
            <div><dt><kbd>1</kbd> to <kbd>4</kbd></dt><dd>Go to a dial. Arrows turn it, Enter asks</dd></div>
            <div><dt><kbd>Q</kbd></dt><dd>Type your own question</dd></div>
            <div><dt><kbd>A</kbd></dt><dd>Anchor the newest clue</dd></div>
            <div><dt><kbd>X</kbd></dt><dd>Cross-check the newest clue, 10 s</dd></div>
            <div><dt><kbd>B</kbd></dt><dd>Ask Betal, 10 s</dd></div>
            <div><dt><kbd>Y</kbd></dt><dd>Go to the year compass</dd></div>
            <div><dt><kbd>?</kbd></dt><dd>Show or hide this list</dd></div>
          </dl>
          <label className="of-check"><input type="checkbox" checked={keysOn} onChange={(e) => switchKeys(e.target.checked)} /><span>Shortcuts on. They never fire while you are typing.</span></label>
        </div>
      </footer>
    </div>
  );
}

function Pins({ left }: { left: number }) {
  return <span className="of-pins" aria-hidden>{Array.from({ length: MAX_ANCHORS }, (_, i) => <i key={i} data-used={i >= left || undefined} />)}</span>;
}

function Timer({ charge, waiting }: { charge: number; waiting: boolean }) {
  const secs = useClock(desk.clock, (c) => Math.ceil(c.remaining / 1000));
  return (
    <div className="of-timer" data-low={secs <= 10 || undefined} data-waiting={waiting || undefined}>
      <span className="of-timer-n" role="timer" aria-label={`${secs} seconds left`}>{mmss(secs * 1000)}</span>
      <span className="of-timer-l">{waiting ? 'clock held' : 'left'}</span>
      {charge > 0 && <span key={charge} className="of-charge" aria-hidden>-10 s</span>}
    </div>
  );
}

const Instruments = memo(function Instruments({ personaId, name, durationMs }: { personaId: string; name: string; durationMs: number }) {
  // Fifty steps across the round: smooth to look at, cheap to render.
  const left = useClock(desk.clock, (c) => Math.ceil((c.remaining / durationMs) * 50) / 50);
  const state = left > 0.6 ? 'holding' : left > 0.3 ? 'drifting' : left > 0 ? 'slipping' : 'lost';
  return (
    <div className="of-inst">
      <div className="of-inst-lens"><Lens personaId={personaId} blur={0.15 + (1 - left) * 0.8} label={`Portrait of ${name}. It blurs as time runs out`} /></div>
      <div className="of-inst-gauge"><Gauge value={left} label="Anchor Device stability" caption={`Anchor Device: ${state}`} danger={left <= 0.2} /></div>
    </div>
  );
});

type Banks = Record<Category, QuestionEntry[]>;
const Ask = memo(function Ask({ v, busy }: { v: DeskView; busy: boolean }) {
  const [text, setText] = useState('');
  const banks = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c, (v.questions ?? []).filter((q) => q.category === c)])) as Banks, [v.questions]);
  // Start each dial somewhere different per case, so the same four questions do not always come first.
  const [turn, setTurn] = useState<Record<Category, number>>(() => {
    const seed = [...v.round!.roundId].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const asked = new Set(v.asked);
    return Object.fromEntries(CATEGORIES.map((c, i) => {
      const list = banks[c]; const from = (seed >>> (i * 5)) % (list.length || 1);
      const k = list.findIndex((_, j) => !asked.has(list[(from + j) % list.length].id));
      return [c, list.length ? (from + Math.max(0, k)) % list.length : 0];
    })) as Record<Category, number>;
  });
  const asked = new Set(v.asked);

  const askDial = async (c: Category, id: string) => {
    await desk.ask({ questionId: id });
    // The dial is disabled while it waits, which can drop keyboard focus: put it back on the wheel.
    if (document.activeElement === document.body) document.querySelector<HTMLElement>(`[data-dial="${c}"] [role=slider]`)?.focus({ preventScroll: true });
    // Turn on to the next question not yet asked, ready for another go.
    const done = new Set(desk.state.asked);
    if (!done.has(id)) return;
    setTurn((t) => {
      const list = banks[c];
      for (let k = 1; k <= list.length; k++) {
        const i = (t[c] + k) % list.length;
        if (!done.has(list[i].id)) return { ...t, [c]: i };
      }
      return t;
    });
  };
  const send = async () => {
    const q = text.trim();
    if (!q || busy) return;
    const before = desk.state.clues.length;
    await desk.ask({ text: q });
    if (desk.state.clues.length > before) setText('');
  };
  const waiting = v.pending?.kind === 'ask';
  return (
    <section className="of-askside" aria-labelledby="of-ask-h">
      <div className="of-row-head"><h2 id="of-ask-h">Ask the traveller</h2><p>Turn a dial to choose a question</p></div>
      {v.questionsError && !v.questions ? (
        <p className="of-error" role="alert">The question bank did not arrive. {v.questionsError} <button type="button" className="of-link" onClick={() => void desk.loadQuestions()}>Try again</button></p>
      ) : (
        <div className="of-dials" data-point={v.notice?.toDials || undefined}>
          {CATEGORIES.map((c) => (
            <div key={c} data-dial={c}>
              <CategoryDial category={c} index={Math.min(turn[c], Math.max(0, banks[c].length - 1))} disabled={busy}
                questions={banks[c].map((q) => ({ id: q.id, text: q.text, asked: asked.has(q.id) }))}
                onIndex={(i) => setTurn((t) => ({ ...t, [c]: i }))} onAsk={(id) => void askDial(c, id)} />
            </div>
          ))}
        </div>
      )}
      <form className="of-ask" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <label htmlFor="of-q">Or ask in your own words</label>
        <div>
          <input id="of-q" type="text" value={text} maxLength={MAX_Q} autoComplete="off" placeholder="What did you have for breakfast?"
            onChange={(e) => setText(e.target.value)} />
          <Button type="submit" aria-disabled={busy || !text.trim()}>Ask</Button>
        </div>
        {text.length > MAX_Q - 40 && <span className="of-count">{MAX_Q - text.length} characters left</span>}
      </form>
      <div className="of-notice" role="status" data-tone={v.notice?.tone}>
        {waiting ? <p>The traveller is thinking. The clock is held.</p>
          : v.notice ? <p>{v.notice.text}</p> : null}
      </div>
    </section>
  );
});

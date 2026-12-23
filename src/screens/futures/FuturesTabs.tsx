import { useRef, useState, type KeyboardEvent } from 'react';
import { Button, Panel } from '../../instruments/index.tsx';
import { go } from '../../lib/router.ts';
import { FutureArt } from './art.tsx';
import type { FutureId } from './reading.ts';
import { FUTURE_IDS, SCENARIOS } from './scenarios.ts';
import './futures.css';

const SHORT: Record<FutureId, string> = { A: 'Commons', B: 'Soft Edit', C: 'Two Pasts' };
/** Compact version for the Atlas screen. */
export function FuturesTabs() {
  const [on, setOn] = useState<FutureId>('A'), list = useRef<HTMLDivElement>(null), s = SCENARIOS[on];
  const key = (e: KeyboardEvent) => {
    const i = FUTURE_IDS.indexOf(on), to = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); setOn(FUTURE_IDS[to]); list.current?.querySelectorAll('button')[to].focus();
  };
  return <Panel title="Where this could go" className="fu-compact">
    <div role="tablist" aria-label="Three futures for 2035" ref={list} onKeyDown={key} className="fu-tabs">
      {FUTURE_IDS.map((id) => <button key={id} type="button" role="tab" id={`fu-tab-${id}`} aria-controls="fu-tabpanel" aria-selected={id === on} tabIndex={id === on ? 0 : -1} onClick={() => setOn(id)}>{SHORT[id]}</button>)}
    </div>
    <div role="tabpanel" id="fu-tabpanel" aria-labelledby={`fu-tab-${on}`} className="fu-tabpanel">
      <div className="fu-thumb"><FutureArt which={on} small /></div>
      <div><p className="fu-name">{s.name}</p><p>{s.line}</p><p className="fu-soft">Illustration. {s.atlas}</p></div>
    </div>
    <Button onClick={() => go('futures', { s: on })}>Read about this future</Button>
  </Panel>;
}

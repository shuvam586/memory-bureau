import { Button, Lens, Stamp } from '../../instruments/index.tsx';
import { desk, type DeskView } from './desk.ts';
import { mmss } from './clock.ts';

export function CaseFile({ v }: { v: DeskView }) {
  const r = v.round!;
  const starting = v.pending?.kind === 'start';
  return (
    <div className="of-file">
      <div className="of-file-tab" aria-hidden>Traveller file</div>
      <div className="of-file-body">
        <div className="of-file-left">
          <div className="of-file-lens"><Lens personaId={r.persona.id} blur={0.35} label={`Portrait of ${r.persona.name}, blurred by the crossing`} /></div>
          <Papers from={r.papersStart} to={r.papersEnd} name={r.persona.name} />
        </div>
        <div className="of-file-main">
          <div className="of-file-stamp"><Stamp tone="violet" rotate={-6} animate>{r.caseNo}</Stamp></div>
          <p className="of-form">Awaiting interview</p>
          <h1 tabIndex={-1}>{r.persona.name}</h1>
          <p className="of-role">{r.persona.role}</p>
          {r.persona.speculative && <p className="of-tag">Speculative fiction: this visitor comes from a future we made up.</p>}
          <p className="of-note">{r.note}</p>
          <section className="of-claim">
            <h2>The memory they swear to</h2>
            <blockquote>{r.claimText}</blockquote>
            <p>At the end you bet on whether this is real or fiction.</p>
          </section>
          <div className="of-acts">
            <Button kind="primary" aria-disabled={starting} onClick={() => void desk.start()}>{starting ? 'Opening…' : 'Open the interview'}</Button>
            <span className="of-aside">Starts the clock at {mmss(r.durationMs)}</span>
          </div>
          {v.error && <p className="of-error" role="alert">{v.error}</p>}
        </div>
      </div>
    </div>
  );
}

/** The traveller's own papers. They claim an era and may well be wrong. */
function Papers({ from, to, name }: { from: number; to: number; name: string }) {
  return (
    <section className="of-papers" aria-labelledby="of-papers-h">
      <h2 id="of-papers-h">Their papers</h2>
      <dl>
        <div><dt>Bearer</dt><dd>{name}</dd></div>
        <div><dt>Claimed era</dt><dd className="of-papers-era">{from} to {to}</dd></div>
        <div><dt>Exact year</dt><dd><svg className="of-smudge" viewBox="0 0 120 26" aria-label="smudged, unreadable" role="img">
          <path d="M3 15c9-11 21-4 33-9s25-6 37-1 26-4 40 3c6 6-7 13-20 12s-24 5-41 2-20 4-34 1S-1 21 3 15Z" />
          <path d="M60 7c13-5 38-3 45 3s-9 9-22 9-32-8-23-12Z" />
        </svg></dd></div>
      </dl>
      <p className="of-papers-warn">Papers can be wrong. Treat the era as a claim, not a clue.</p>
    </section>
  );
}

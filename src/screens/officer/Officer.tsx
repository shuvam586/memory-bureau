import { useEffect, useRef, useState } from 'react';
import { MAX_ASKS } from '../../../shared/types.ts';
import { useSettings } from '../../lib/settings.ts';
import { Compass } from '../onboarding/compass/Compass.tsx';
import { readIdentity } from '../onboarding/idcard/identity.ts';
import { Menu } from '../onboarding/Menu.tsx';
import { OfficerBack } from './art/OfficerBack.tsx';
import { TravellerHologram } from './art/TravellerHologram.tsx';
import { asksLeft, game, useGame, type Game } from './game.ts';
import { Evidence } from './Evidence.tsx';
import { Questions } from './Questions.tsx';
import { Speech } from './Speech.tsx';
import { YearPicker } from './YearPicker.tsx';
import '../onboarding/onboarding.css'; // the menu's looks live there
import './officer.css';

/** Laid out like an old handheld battle: the traveller stands top right, you stand bottom left, the talking happens below. */
export default function Officer() {
  const g = useGame();
  const { reducedMotion } = useSettings();
  const [talking, setTalking] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const shown = useRef(g.phase);
  const { round, phase } = g;

  useEffect(() => { game.enter(); }, []);
  // A new panel: go to its heading, so keyboard and screen reader users arrive where the eye does.
  useEffect(() => {
    if (shown.current === phase) return;
    shown.current = phase;
    const root = panel.current!.parentElement!;
    for (const el of [root, panel.current!]) el.scrollTo(0, 0); // one or the other scrolls, on phones
    if (phase === 'dating') panel.current!.querySelector('.of-date')?.scrollIntoView({ block: 'nearest' });
    if (phase !== 'calling') panel.current!.querySelector<HTMLElement>('.of-panel h2')?.focus({ preventScroll: true });
  }, [phase]);

  return (
    <div className="of" data-phase={phase}>
      <section className="of-scene" aria-label="The counter">
        <TravellerPlate g={g} />
        <div className="of-foe">
          <div className="of-lamp"><Compass spinning={false} flipped projecting reduced={reducedMotion} /></div>
          {round && <div className="of-holo" key={round.roundId}>
            <i className="of-beam" aria-hidden />
            <div className="of-figure"><TravellerHologram personaId={round.persona.id} talking={talking} reduced={reducedMotion} /></div>
          </div>}
        </div>
        <div className="of-me"><OfficerBack /></div>
        <OfficerPlate g={g} />
      </section>
      <section className="of-console" ref={panel} aria-label="Interview">
        <Speech g={g} reduced={reducedMotion} onTalking={setTalking} />
        {phase === 'dating' ? <YearPicker g={g} /> : phase === 'closed' ? <Evidence g={g} /> : <Questions g={g} />}
      </section>
      <a className="of-home" href="#/">Front desk</a>
      <Menu />
    </div>
  );
}

/** Four wells for the year: blank while asking, your pick while choosing, the truth at the end. */
function TravellerPlate({ g }: { g: Game }) {
  const { round, phase, result, year } = g;
  const digits = result ? String(result.originYear) : phase === 'dating' && year ? String(year) : '????';
  const said = result ? `Arrived from ${result.originYear}` : phase === 'dating' && year ? `Your guess so far: ${year}` : 'Arrived from: unknown';
  return (
    <div className="of-plate of-plate-foe">
      <div>
        <h1 className="of-name" tabIndex={-1}>{round?.persona.name ?? 'Next, please'}</h1>
        <p className="of-role">{round?.persona.role ?? 'Nobody at the counter yet'}</p>
      </div>
      <p className="of-year" data-known={!!result || undefined}>
        <span aria-hidden>{result || phase !== 'dating' ? 'Arrived from' : 'Your guess'}</span>
        <span className="visually-hidden">{said}</span>
        <span className="of-digits" aria-hidden>{[...digits].map((d, i) => <b key={`${i}${result ? 'r' : ''}`} style={{ '--i': i } as React.CSSProperties}>{d}</b>)}</span>
      </p>
    </div>
  );
}

function OfficerPlate({ g }: { g: Game }) {
  const [me] = useState(readIdentity);
  const left = asksLeft(g);
  return (
    <div className="of-plate of-plate-me">
      <p className="of-name"><small>Officer</small> {me.sign}</p>
      <div className="of-left">
        <p>Questions left <b>{left}</b></p>
        <span className="of-pips" aria-hidden>{Array.from({ length: MAX_ASKS }, (_, i) => <i key={i} data-spent={i >= left || undefined} />)}</span>
      </div>
    </div>
  );
}

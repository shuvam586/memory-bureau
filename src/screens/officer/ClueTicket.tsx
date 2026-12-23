import { memo } from 'react';
import { Button, Ticket } from '../../instruments/index.tsx';
import type { ComposedBy } from '../../../shared/types.ts';
import { useClock } from './clock.ts';
import { desk } from './desk.ts';
import { MAX_ANCHORS, type HeldClue } from './machine.ts';

export const STAMP = { testimony: 'Testimony', player: 'Player testimony', reconstructed: 'Reconstructed' } as const;
export const CROSS = { fits: 'Fits the papers', conflicts: 'Conflicts with the papers', unsupported: 'The Record cannot say' } as const;
export const composed = (by?: ComposedBy) => (by === 'claude' ? 'AI composed' : 'Composed by rule, no AI');

/** Claims are quoted on screen, so quotation marks inside them become single ones. */
export const quoted = (s: string) => `\u201C${s.replace(/"([^"]*)"/g, '\u2018$1\u2019')}\u201D`;

interface Props { held: HeldClue; no: number; anchorsLeft: number; busy: boolean; checking: boolean }

export const ClueTicket = memo(function ClueTicket({ held, no, anchorsLeft, busy, checking }: Props) {
  const { clue, anchored, faded, cross, bornAt } = held;
  // Whole seconds only: one re-render a second per live ticket.
  const secs = useClock(desk.clock, () => (anchored || faded ? 0 : Math.ceil(((1 - desk.fadeOf(bornAt)) * desk.fadeMs) / 1000)));
  if (faded) {
    return (
      <li className="of-clue" data-faded data-clue={clue.id}>
        <Ticket fade={1}>
          <p className="of-clue-q">{clue.questionText}</p>
          <p className="of-clue-lost">Answer lost to the crossing.</p>
        </Ticket>
      </li>
    );
  }
  // Fully legible for the first third, then the violet comes in.
  const gone = anchored ? 0 : 1 - (secs * 1000) / desk.fadeMs;
  const fade = Math.min(0.92, Math.max(0, (gone - 0.35) / 0.65) ** 1.2);
  return (
    <li className="of-clue" data-clue={clue.id} data-anchored={anchored || undefined}>
      <Ticket pinned={anchored} fade={fade} stamp={STAMP[clue.stamp]}
        footer={(
          <div className="of-clue-foot">
            {anchored ? <span className="of-clue-held">Anchored for good</span> : (
              <Button aria-disabled={anchorsLeft === 0} onClick={() => desk.anchor(clue.id)}
                aria-label={anchorsLeft === 0 ? `No anchors left for clue ${no}` : `Anchor clue ${no}. ${anchorsLeft} of ${MAX_ANCHORS} anchors left`}>
                {anchorsLeft === 0 ? 'No anchors left' : 'Anchor'}
              </Button>
            )}
            {!cross && (
              <Button kind="quiet" aria-disabled={busy} onClick={() => void desk.crossCheck(clue.id)}
                aria-label={`Cross-check clue ${no} against the Record. Costs 10 seconds`}>
                {checking ? 'Checking…' : <>Cross-check <span className="of-cost">10 s</span></>}
              </Button>
            )}
            {!anchored && <span className="of-clue-secs" aria-hidden>{secs} s</span>}
          </div>
        )}>
        <p className="of-clue-q">{clue.questionText}</p>
        <p className="of-clue-a">{clue.text}</p>
        {clue.stamp === 'reconstructed' && <p className="of-clue-by">Not in the file: rebuilt from records of the era. {composed(clue.composedBy)}.</p>}
        {cross && <p className="of-cross" data-verdict={cross.verdict}><b>{CROSS[cross.verdict]}.</b> {cross.message}</p>}
      </Ticket>
    </li>
  );
});

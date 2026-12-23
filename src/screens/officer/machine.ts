// The officer's round as a pure state machine. No timers, no network, no DOM: see desk.ts for those.
import type {
  Clue, ComposedBy, CrossCheckResponse, Feeling, Minutes, OfficerResult, OfficerRound,
} from '../../../shared/types.ts';

export type Phase = 'briefing' | 'casefile' | 'interview' | 'verdict' | 'reveal';
export type PendingKind = 'open' | 'start' | 'ask' | 'cross' | 'hint' | 'close' | 'submit';
export interface Pending { kind: PendingKind; clueId?: string }
export const MAX_ANCHORS = 3;
/** Where the year needle starts: mid-scale, so it says nothing about the case. */
export const NEEDLE_REST = 1988;

export interface HeldClue {
  clue: Clue;              // text is emptied once the clue is lost
  bornAt: number;          // active clock time, ms
  anchored: boolean;
  faded: boolean;
  cross?: Pick<CrossCheckResponse, 'verdict' | 'message'>;
}
export interface Riddle { status: 'riddle' | 'declined'; text: string; composedBy: ComposedBy }
export interface Notice { tone: 'reply' | 'warn' | 'error'; text: string; toDials?: boolean }

export interface State {
  phase: Phase;
  minutes: Minutes;
  round: OfficerRound | null;
  pending: Pending | null;
  clues: HeldClue[];       // oldest first
  asked: string[];         // bank question ids already put to the traveller
  riddle: Riddle | null;
  notice: Notice | null;
  error: string | null;    // phase-level failure (opening, starting, submitting)
  charge: number;          // increments each time ten seconds are taken
  closedBy: 'officer' | 'clock' | null;
  leftMs: number;          // time left when the interview closed
  era: number; eraSet: boolean;
  verdict: 'real' | 'fiction' | null;
  confidence: number;
  feeling: Feeling | null;
  result: OfficerResult | null;
  expired: boolean;
}

export const initial = (minutes: Minutes = 1): State => ({
  phase: 'briefing', minutes, round: null, pending: null, clues: [], asked: [], riddle: null, notice: null,
  error: null, charge: 0, closedBy: null, leftMs: 0, era: 1985, eraSet: false, verdict: null, confidence: 0.7,
  feeling: null, result: null, expired: false,
});

export type Action =
  | { type: 'reset' }
  | { type: 'minutes'; minutes: Minutes }
  | { type: 'pending'; pending: Pending }
  | { type: 'failed'; message: string; where: 'notice' | 'error' }
  | { type: 'opened'; round: OfficerRound }
  | { type: 'started' }
  | { type: 'clue'; clue: Clue; now: number; matched?: string }
  | { type: 'noAnswer'; message: string; questionId?: string; toDials?: boolean }
  | { type: 'crossed'; clueId: string; cross: HeldClue['cross']; charged: boolean }
  | { type: 'riddle'; riddle: Riddle; charged: boolean }
  | { type: 'anchor'; clueId: string }
  | { type: 'faded'; ids: string[] }
  | { type: 'closed'; by: 'officer' | 'clock'; leftMs: number }
  | { type: 'era'; year: number }
  | { type: 'verdict'; verdict: 'real' | 'fiction' }
  | { type: 'confidence'; value: number }
  | { type: 'feeling'; feeling: Feeling }
  | { type: 'result'; result: OfficerResult }
  | { type: 'expired' };

export const anchorsUsed = (s: State) => s.clues.filter((c) => c.anchored).length;
const add = (list: string[], id?: string | null) => (id && !list.includes(id) ? [...list, id] : list);

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'reset': return initial(s.minutes);
    case 'minutes': return s.phase === 'briefing' ? { ...s, minutes: a.minutes } : s;
    case 'pending': return { ...s, pending: a.pending, error: null };
    case 'failed': return a.where === 'notice'
      ? { ...s, pending: null, notice: { tone: 'error', text: a.message } }
      : { ...s, pending: null, error: a.message };
    case 'opened': return {
      ...initial(s.minutes), phase: 'casefile', round: a.round,
      era: NEEDLE_REST,
    };
    case 'started': return s.phase === 'casefile' ? { ...s, phase: 'interview', pending: null, error: null } : s;
    case 'clue': {
      const asked = add(add(s.asked, a.clue.questionId), a.matched);
      if (s.clues.some((c) => c.clue.id === a.clue.id)) return { ...s, pending: null, asked };
      return {
        ...s, pending: null, notice: null, asked,
        clues: [...s.clues, { clue: a.clue, bornAt: a.now, anchored: false, faded: false }],
      };
    }
    case 'noAnswer': return {
      ...s, pending: null, asked: add(s.asked, a.questionId),
      notice: { tone: a.toDials ? 'warn' : 'reply', text: a.message, toDials: a.toDials },
    };
    case 'crossed': return {
      ...s, pending: null, notice: null, charge: s.charge + (a.charged ? 1 : 0),
      clues: s.clues.map((c) => (c.clue.id === a.clueId && !c.faded ? { ...c, cross: a.cross } : c)),
    };
    case 'riddle': return { ...s, pending: null, notice: null, riddle: a.riddle, charge: s.charge + (a.charged ? 1 : 0) };
    case 'anchor':
      if (s.phase !== 'interview' || anchorsUsed(s) >= MAX_ANCHORS) return s;
      return { ...s, clues: s.clues.map((c) => (c.clue.id === a.clueId && !c.faded ? { ...c, anchored: true } : c)) };
    case 'faded': return {
      ...s,
      clues: s.clues.map((c) => (a.ids.includes(c.clue.id) && !c.anchored
        ? { ...c, faded: true, cross: undefined, clue: { ...c.clue, text: '' } } : c)),
    };
    case 'closed': return s.phase === 'interview'
      ? { ...s, phase: 'verdict', pending: null, notice: null, error: null, closedBy: a.by, leftMs: Math.max(0, a.leftMs) } : s;
    case 'era': return s.phase === 'interview' || s.phase === 'verdict' ? { ...s, era: a.year, eraSet: true } : s;
    case 'verdict': return { ...s, verdict: a.verdict };
    case 'confidence': return { ...s, confidence: a.value };
    case 'feeling': return { ...s, feeling: a.feeling };
    case 'result': return s.result ? s : { ...s, phase: 'reveal', pending: null, error: null, result: a.result };
    case 'expired': return { ...s, pending: null, expired: true };
  }
}

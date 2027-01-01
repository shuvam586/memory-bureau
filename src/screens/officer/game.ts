// The round, held outside React so that a look at the Atlas does not lose it.
import { useSyncExternalStore } from 'react';
import { MAX_ASKS, type OfficerAnswer, type OfficerResult, type OfficerRound } from '../../../shared/types.ts';
import { api, ApiFailure } from '../../lib/api.ts';
import { play } from '../../lib/sound.ts';
import { recordRound } from './history.ts';

export interface Game {
  phase: 'calling' | 'asking' | 'dating' | 'closed';
  round: OfficerRound | null;
  answers: OfficerAnswer[];   // in the order asked
  shown: string | null;       // the question whose answer is in the speech box
  waiting: string | null;     // 'guess', or the question on its way to the traveller
  year: number | null;        // null until the officer touches the dial
  error: string | null;
  lost: boolean;              // the server has let go of this round: only a new one will do
  result: OfficerResult | null;
  previousBest: number;
}
const FRESH: Game = {
  phase: 'calling', round: null, answers: [], shown: null, waiting: null, year: null, error: null, lost: false, result: null, previousBest: 0,
};

// A reload picks the round up again. The server may have let go of it by then, and says so.
const KEY = 'bti.officer.round.v1';
const kept = (): Game => {
  try {
    const g = JSON.parse(sessionStorage.getItem(KEY) ?? '') as Game;
    if (g?.round?.roundId && g.round.questions.length && Array.isArray(g.answers)) return { ...FRESH, ...g, waiting: null };
  } catch { /* nothing kept, or storage is blocked */ }
  return FRESH;
};
let state = kept();
const subs = new Set<() => void>();
const set = (patch: Partial<Game>) => {
  state = { ...state, ...patch }; subs.forEach((f) => f());
  try { if (state.round) sessionStorage.setItem(KEY, JSON.stringify(state)); else sessionStorage.removeItem(KEY); } catch { /* lasts until a reload */ }
};
export const peek = () => state;
export const useGame = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, peek);

export const asksLeft = (g: Pick<Game, 'answers'>) => MAX_ASKS - g.answers.length;
export const answerTo = (g: Pick<Game, 'answers'>, questionId: string | null) => g.answers.find((a) => a.questionId === questionId);

const words = (e: unknown) => (e instanceof Error ? e.message : 'The Bureau could not process that. Try again.');
const isLost = (e: unknown) => e instanceof ApiFailure && e.code === 'round_expired';

let call = 0; // a reply to a round that has since been abandoned is dropped
export const game = {
  async next() {
    const mine = ++call;
    set(FRESH);
    try {
      const round = await api.newRound();
      if (mine === call) { set({ round, phase: 'asking' }); play('paper'); }
    } catch (e) { if (mine === call) set({ error: words(e) }); }
  },
  /** Only the first visit calls a traveller by itself. */
  enter() { if (!state.round && !state.error && !call) void game.next(); },

  async ask(questionId: string) {
    const { round, waiting, phase } = state;
    if (!round || waiting || phase !== 'asking') return;
    if (answerTo(state, questionId)) { set({ shown: questionId, error: state.lost ? state.error : null }); play('tick'); return; }
    if (asksLeft(state) <= 0 || state.lost) return;
    const mine = call;
    set({ waiting: questionId, error: null }); play('pin');
    try {
      const { answer } = await api.ask(round.roundId, questionId);
      if (mine !== call) return;
      set({ waiting: null, shown: questionId, answers: answerTo(state, questionId) ? state.answers : [...state.answers, answer] });
    } catch (e) { if (mine === call) set({ waiting: null, error: words(e), lost: isLost(e) }); }
  },

  date(on: boolean) {
    if (state.lost) return;
    if (on ? state.phase !== 'asking' || !state.answers.length || state.waiting : state.phase !== 'dating' || state.waiting) return;
    set({ phase: on ? 'dating' : 'asking', error: null }); play('ratchet');
  },
  setYear(year: number) { if (year !== state.year && !state.waiting) { set({ year }); play('tick'); } },

  async guess() {
    const { round, waiting, phase, year, lost } = state;
    if (!round || waiting || lost || year === null || phase !== 'dating') return;
    const mine = call;
    set({ waiting: 'guess', error: null });
    try {
      const result = await api.guess(round.roundId, year);
      if (mine !== call) return;
      set({ waiting: null, phase: 'closed', result, previousBest: recordRound(round.caseNo, result) }); play('stamp');
    } catch (e) { if (mine === call) set({ waiting: null, error: words(e), lost: isLost(e) }); }
  },
};

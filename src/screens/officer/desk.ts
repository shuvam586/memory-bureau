// The officer's desk: joins the pure machine to the clock and the server. One instance lives outside React, so
// StrictMode, re-mounts and a trip to another screen can never duplicate a request or lose a round.
import { useSyncExternalStore } from 'react';
import type { ComposedBy, Feeling, Minutes, OfficerSubmission, QuestionEntry, Timed } from '../../../shared/types.ts';
import { api, ApiFailure } from '../../lib/api.ts';
import { getSettings, setSettings } from '../../lib/settings.ts';
import { play } from '../../lib/sound.ts';
import { RoundClock } from './clock.ts';
import { recordRound } from './history.ts';
import { anchorsUsed, initial, MAX_ANCHORS, reduce, type Action, type PendingKind, type State } from './machine.ts';

const FADE_MS = 20_000;
const WARNINGS: [number, string][] = [
  [60_000, 'One minute left.'], [30_000, '30 seconds left.'], [10_000, '10 seconds left.'],
];

export type Examiner = { status: 'idle' | 'loading' } | { status: 'ready'; text: string; composedBy: ComposedBy } | { status: 'failed'; message: string };

class Desk {
  state: State = initial();
  questions: QuestionEntry[] | null = null;
  questionsError: string | null = null;
  spoken = '';             // aria-live line for time and events
  previousBest = 0;
  examiner: Examiner = { status: 'idle' };
  onScreen = false;
  fadeMs = FADE_MS;
  clock = new RoundClock(() => this.tick());
  private subs = new Set<() => void>();
  private epoch = 0;       // bumps on reset, so late replies for an abandoned case are dropped
  private warned = 0;
  private serverClosed = false;
  private view = this.snapshot();

  private snapshot() {
    return { ...this.state, questions: this.questions, questionsError: this.questionsError, spoken: this.spoken, previousBest: this.previousBest, examiner: this.examiner };
  }
  private emit() { this.view = this.snapshot(); this.subs.forEach((f) => f()); }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getView = () => this.view;

  dispatch(a: Action) {
    const next = reduce(this.state, a);
    if (next === this.state) return;
    this.state = next; this.emit();
  }
  private say(line: string) { this.spoken = line; this.emit(); }
  private sound(s: Parameters<typeof play>[0]) { if (this.onScreen) play(s); }

  // ---------- clock ----------
  fadeOf(bornAt: number) { return Math.min(1, Math.max(0, (this.clock.active - bornAt) / this.fadeMs)); }

  private tick() {
    const s = this.state;
    if (s.phase !== 'interview') return this.clock.pause();
    const lost = s.clues.filter((c) => !c.anchored && !c.faded && this.fadeOf(c.bornAt) >= 1).map((c) => c.clue.id);
    if (lost.length) this.dispatch({ type: 'faded', ids: lost });
    const left = this.clock.remaining;
    if (left <= 0) return this.timeUp();
    const total = s.round!.durationMs;
    let stage = 0; let line = '';
    WARNINGS.forEach(([ms, text], i) => { if (left <= ms && total > ms) { stage = i + 1; line = text; } });
    if (stage > this.warned) { this.warned = stage; this.say(line); this.sound('warn'); }
  }

  private timeUp() {
    this.clock.pause();
    this.dispatch({ type: 'closed', by: 'clock', leftMs: 0 });
    this.say('Time is up. The interview has closed. The final question has no time limit.');
    this.sound('bell');
    this.closeOnServer().catch(() => { /* submit closes it again */ });
  }
  private async closeOnServer() {
    const id = this.state.round?.roundId; const epoch = this.epoch;
    if (!id || this.serverClosed) return;
    const t = await api.close(id);
    if (epoch === this.epoch) this.serverClosed = true;
    return t;
  }

  // ---------- requests ----------
  /** One request at a time. The countdown and the fades hold while it is out, then resync. */
  private async request<R>(kind: PendingKind, call: (roundId: string) => Promise<R>, done: (r: R, spentMs: number) => void, clueId?: string) {
    if (this.state.pending || this.state.expired) return;
    const epoch = this.epoch;
    const timed = this.state.phase === 'interview';
    this.clock.pause();
    const before = this.clock.remaining;
    this.dispatch({ type: 'pending', pending: { kind, clueId } });
    try {
      const r = await call(this.state.round?.roundId ?? '');
      if (epoch !== this.epoch) return;
      const left = (r as Partial<Timed>).remainingMs;
      done(r, timed && left !== undefined ? before - left : 0);
      if (this.state.phase !== 'interview') return;
      if (left !== undefined && left <= 0) return this.timeUp();
      this.clock.run(left);
    } catch (e) {
      if (epoch !== this.epoch) return;
      const f = e instanceof ApiFailure ? e : new ApiFailure('The Bureau could not process that. Try again.', 'server');
      if (f.code === 'round_expired' || (f.code === 'not_found' && this.state.round)) {
        this.clock.pause(); this.dispatch({ type: 'expired' }); this.say('This case has lapsed.');
        return;
      }
      if (f.code === 'round_closed' && timed) return this.timeUp();
      this.dispatch({ type: 'failed', message: f.message, where: timed ? 'notice' : 'error' });
      if (this.state.phase === 'interview') this.clock.run();
    }
  }

  loadQuestions = async () => {
    if (this.questions) return;
    this.questionsError = null; this.emit();
    try { this.questions = await api.questions(); } catch (e) { this.questionsError = (e as Error).message; }
    this.emit();
  };

  setMinutes = (minutes: Minutes) => this.dispatch({ type: 'minutes', minutes });

  open = () => {
    void this.loadQuestions();
    const { extendedTime } = getSettings();
    return this.request('open', () => api.newRound({ minutes: this.state.minutes, extendedTime }), (round) => {
      this.fadeMs = FADE_MS * (extendedTime ? 1.5 : 1);
      this.warned = 0; this.serverClosed = false; this.clock.reset();
      this.dispatch({ type: 'opened', round }); this.sound('paper');
    });
  };
  start = () => this.request('start', async (id) => { await this.loadQuestions(); return api.start(id); }, (r) => {
    this.clock.remaining = r.remainingMs;
    this.dispatch({ type: 'started' }); this.sound('bell');
    this.say(`The interview is open. ${Math.round(r.remainingMs / 1000)} seconds on the clock.`);
  });

  ask = (q: { questionId: string } | { text: string }) => this.request('ask', (id) => api.ask(id, q), (r) => {
    const qid = r.matched?.questionId ?? ('questionId' in q ? q.questionId : undefined);
    if (r.clue && !this.state.clues.some((c) => c.clue.id === r.clue!.id)) {
      this.dispatch({ type: 'clue', clue: r.clue, now: this.clock.active, matched: r.matched?.questionId });
      this.sound('paper');
      return;
    }
    const message = r.message ?? (r.status === 'repeat' ? 'Already asked. The answer is on its ticket, if you can still read it.' : 'No answer came back.');
    this.dispatch({ type: 'noAnswer', message, questionId: r.status === 'searchFailed' ? undefined : qid, toDials: r.status === 'searchFailed' });
  });

  crossCheck = (clueId: string) => {
    const c = this.state.clues.find((x) => x.clue.id === clueId);
    if (!c || c.faded || c.cross) return;
    return this.request('cross', (id) => api.crossCheck(id, clueId), (r, spent) => {
      this.dispatch({ type: 'crossed', clueId, cross: { verdict: r.verdict, message: r.message }, charged: spent > 5000 });
      this.say(`Cross-check: ${r.message}`); this.sound('stamp');
    }, clueId);
  };
  hint = () => this.request('hint', (id) => api.hint(id), (r, spent) => {
    this.dispatch({ type: 'riddle', riddle: { status: r.status, text: r.text, composedBy: r.composedBy }, charged: spent > 5000 });
    this.sound('ratchet');
  });

  anchor = (clueId: string) => {
    const c = this.state.clues.find((x) => x.clue.id === clueId);
    if (!c || c.anchored || c.faded || anchorsUsed(this.state) >= MAX_ANCHORS) return;
    this.dispatch({ type: 'anchor', clueId });
    this.sound('pin');
    const n = MAX_ANCHORS - anchorsUsed(this.state);
    this.say(`Clue anchored. ${n} ${n === 1 ? 'anchor' : 'anchors'} left.`);
  };

  close = () => this.request('close', () => this.closeOnServer(), (r) => {
    this.dispatch({ type: 'closed', by: 'officer', leftMs: r?.remainingMs ?? this.clock.remaining });
    this.say('Interview closed. The clock has stopped.');
  });

  submit = () => {
    const { era, verdict, confidence, feeling, round } = this.state;
    if (!verdict || !feeling || !round || this.state.phase !== 'verdict') return;
    const body: OfficerSubmission = { eraGuess: era, verdict, confidence, feeling: feeling as Feeling };
    return this.request('submit', async (id) => { await this.closeOnServer(); return api.submit(id, body); }, (result) => {
      this.previousBest = recordRound(round.caseNo, result);
      setSettings({ atlasUnlocked: true });
      this.dispatch({ type: 'result', result }); this.sound('stamp');
      void this.loadVerdict();
    });
  };
  /** The Examiner writes separately, so a slow or absent line never holds up the result. */
  loadVerdict = async () => {
    const id = this.state.round?.roundId; const epoch = this.epoch;
    if (!id || this.examiner.status === 'loading') return;
    this.examiner = { status: 'loading' }; this.emit();
    let next: Examiner;
    try { next = { status: 'ready', ...(await api.verdict(id)) }; } catch (e) { next = { status: 'failed', message: (e as Error).message }; }
    if (epoch !== this.epoch) return;
    this.examiner = next; this.emit();
  };

  reset = () => { this.epoch++; this.clock.reset(); this.spoken = ''; this.examiner = { status: 'idle' }; this.dispatch({ type: 'reset' }); };
  next = () => { this.reset(); return this.open(); };
}

export const desk = new Desk();
export const useDesk = () => useSyncExternalStore(desk.subscribe, desk.getView);
export type DeskView = ReturnType<typeof useDesk>;
export const inProgress = (s: State) => !s.expired && (s.phase === 'interview' || s.phase === 'verdict');

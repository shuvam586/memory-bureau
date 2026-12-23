// The Officer round. The server owns the clock and the truth; nothing here leaks either before submit.
import type * as T from '../shared/types.ts';
import { PENALTY_MS } from '../shared/types.ts';
import { beliefFrom, brierOf, scoreOfficer } from '../shared/scoring.ts';
import { BETAL_DECLINES } from './ai.ts';
import { atlasNode, inEra, newId, records, reveal, RoundStore, sharedTopics, type Deps } from './cases.ts';
import { badRequest, HttpError, notStarted, roundClosed } from './errors.ts';
import type { ExaminerFacts } from './examiner.ts';
import { pick, revealsYear, shuffle } from './text.ts';

interface HeldClue { clue: T.Clue; refIds: string[]; check?: Omit<T.CrossCheckResponse, 'remainingMs'> }
interface Round {
  id: string; case: T.CaseEntry; persona: T.PersonaEntry;
  state: 'created' | 'running' | 'closed';
  durationMs: number; spentMs: number;
  /** When the clock last began to run, and how many requests are holding it still. */
  resumedAt: number; holds: number;
  testimonies: T.Testimony[];
  clues: HeldClue[]; declined: Map<string, string>; hinted: Set<string>;
  queue: Promise<unknown>;
  nodeId: string; result?: Promise<T.OfficerResult>; done?: { result: T.OfficerResult; verdict: 'real' | 'fiction' };
  examined?: Promise<T.ExaminerVerdict>;
}

const UNMATCHED = [
  'The traveller tilts their head politely. That question is not on any form we hold. Try one of the four dials.',
  'The interpreter shrugs. Rephrase it, or turn a dial for a question the traveller can answer.',
  'The traveller nods, understanding nothing. The dials hold the approved questions.',
  'Your question has been filed under "Miscellaneous", which is a bin. The dials may serve you better.',
];
const REPEATS = [
  'You have asked that one already. The answer is on your clue card and has not improved. No charge.',
  'The traveller points at the card they gave you earlier. No charge.',
];
const DECLINES = [
  'The traveller frowns. "That part has gone soft. I would only be making it up."',
  '"I had that memory when I got on," says the traveller, checking their pockets. Nothing on file fills the gap.',
  'The traveller opens their mouth, then closes it. The era records are too thin to help either.',
];
const SEARCH_DOWN = 'The question index is not answering, so typed questions cannot be matched right now. The four dials still work.';
const SEALED = 'This card rests on the very claim you are judging. The Record will not rule on it before you do.';
const VERDICTS = {
  fits: ['The Record nods. This sits comfortably within the years on the papers.', 'Stamped: consistent with the papers.'],
  conflicts: ['The Record coughs. This does not belong to the years on the papers.', 'Stamped in red: at odds with the papers.'],
  unsupported: ['The Record has nothing solid behind this card. Hearsay is not proof either way.', 'No record supports this. The drawer contains one paperclip and a shrug.'],
};

export class Officer {
  private rounds: RoundStore<Round>;
  private d: Deps;
  constructor(d: Deps) { this.d = d; this.rounds = new RoundStore(d.now); }

  private remaining(r: Round) {
    const running = r.state === 'running' && r.holds === 0 ? this.d.now() - r.resumedAt : 0;
    return Math.max(0, Math.round(r.durationMs - r.spentMs - running));
  }
  /** Holds the clock while the server works, one request at a time per round. */
  private async held<R>(r: Round, job: () => Promise<R>): Promise<R> {
    if (r.holds++ === 0 && r.state === 'running') r.spentMs += this.d.now() - r.resumedAt;
    const run = r.queue.then(job);
    r.queue = run.catch(() => {});
    try { return await run; }
    finally { if (--r.holds === 0) r.resumedAt = this.d.now(); }
  }
  private mustBeOpen(r: Round) {
    if (r.state === 'created') throw notStarted();
    if (r.state === 'closed' || this.remaining(r) <= 0) throw roundClosed();
  }
  private stop(r: Round) {
    if (r.state !== 'running') return;
    if (r.holds === 0) r.spentMs += this.d.now() - r.resumedAt;
    r.state = 'closed';
  }

  async create(minutes: T.Minutes, extendedTime: boolean): Promise<T.OfficerRound> {
    const { repo, dealer, rng } = this.d;
    const chosen = dealer.deal(repo.catalog.cases);
    const persona = repo.catalog.persona(chosen.personaId)!;
    const r = this.rounds.add({
      id: newId('r'), case: chosen, persona, state: 'created',
      durationMs: Math.round(minutes * 60_000 * (extendedTime ? 1.5 : 1)), spentMs: 0, resumedAt: 0, holds: 0,
      testimonies: shuffle(await repo.eligibleTestimonies(chosen.id), rng),
      clues: [], declined: new Map(), hinted: new Set(), queue: Promise.resolve(), nodeId: newId('n'),
    });
    return {
      roundId: r.id, caseNo: `BTI/2035/${String(1 + Math.floor(rng() * 9999)).padStart(4, '0')}`,
      persona: { id: persona.id, name: persona.name, role: persona.role, speculative: !!persona.speculative },
      note: chosen.note, claimText: chosen.claimText,
      papersStart: chosen.papersStart, papersEnd: chosen.papersEnd, durationMs: r.durationMs,
    };
  }

  start(id: string): T.StartResponse {
    const r = this.rounds.get(id);
    if (r.state === 'created') { r.state = 'running'; r.resumedAt = this.d.now(); }
    return { remainingMs: this.remaining(r) };
  }

  close(id: string): T.Timed {
    const r = this.rounds.get(id);
    if (r.state === 'created') throw notStarted();
    this.stop(r);
    return { remainingMs: this.remaining(r) };
  }

  async ask(id: string, q: { questionId: string } | { text: string }): Promise<T.AskResponse> {
    const r = this.rounds.get(id);
    this.mustBeOpen(r);
    const { rng, repo } = this.d;
    return this.held(r, async () => {
      this.mustBeOpen(r);
      let question: T.QuestionEntry | undefined;
      let matched: T.AskResponse['matched'];
      const reply = (x: Omit<T.AskResponse, 'remainingMs'>): T.AskResponse =>
        ({ ...x, ...(matched ? { matched } : {}), remainingMs: this.remaining(r) });
      if ('questionId' in q) {
        question = repo.catalog.question(q.questionId);
        if (!question) throw badRequest('That question is not in the bank. Turn a dial and pick another.');
      } else {
        let best;
        try { best = (await repo.searchQuestions(q.text))[0]; }
        catch (e) {
          console.warn(`[search] question search failed: ${(e as Error).name}`);
          return reply({ status: 'searchFailed', message: SEARCH_DOWN });
        }
        if (!best) return reply({ status: 'unmatched', message: pick(UNMATCHED, rng) });
        question = best.entry;
        matched = { questionId: question.id, text: question.text, score: best.score, engine: repo.kind === 'mongodb' ? 'atlas' : 'local' };
      }
      const had = r.clues.find((c) => c.clue.questionId === question.id);
      if (had) return reply({ status: 'repeat', clue: had.clue, message: pick(REPEATS, rng) });
      const refused = r.declined.get(question.id);
      if (refused) return reply({ status: 'declined', message: refused });

      const found = this.fromTestimony(r, question) ?? await this.reconstruct(r, question);
      if (!found) {
        const message = pick(DECLINES, rng);
        r.declined.set(question.id, message);
        return reply({ status: 'declined', message });
      }
      r.clues.push(found);
      return reply({ status: 'answered', clue: found.clue });
    });
  }

  private clueFor(q: T.QuestionEntry, text: string, stamp: T.Clue['stamp'], composedBy?: T.ComposedBy): T.Clue {
    return { id: newId('c'), questionId: q.id, questionText: q.text, category: q.category, text, stamp, ...(composedBy ? { composedBy } : {}) };
  }
  /** The round's own testimony is first in the list; the case's others fill its gaps. */
  private fromTestimony(r: Round, q: T.QuestionEntry): HeldClue | null {
    for (const t of r.testimonies) {
      const a = t.answers.find((x) => x.questionId === q.id);
      const refIds = a?.refIds.filter((x) => this.d.repo.catalog.item(x)) ?? [];
      if (!a || !refIds.length || revealsYear(a.text)) continue;
      const stamp = t.origin === 'player' ? 'player' : t.origin === 'reconstructed' ? 'reconstructed' : 'testimony';
      return { clue: this.clueFor(q, a.text, stamp, stamp === 'reconstructed' ? 'rules' : undefined), refIds };
    }
    return null;
  }
  private async reconstruct(r: Round, q: T.QuestionEntry): Promise<HeldClue | null> {
    const used = new Set(r.clues.flatMap((c) => c.refIds));
    const evidence = this.eraRecords(r).filter((e) => !used.has(e.id) && sharedTopics(e.topics, q.topics) > 0)
      .map((e) => ({ e, fit: sharedTopics(e.topics, q.topics) + (e.category === q.category ? 1.5 : 0) }))
      .sort((a, b) => b.fit - a.fit || (a.e.eraEnd - a.e.eraStart) - (b.e.eraEnd - b.e.eraStart)).slice(0, 5).map((x) => x.e);
    if (!evidence.length) return null;
    const made = await this.d.ai.reconstruct(r.persona, q, evidence);
    return made && { clue: this.clueFor(q, made.text, 'reconstructed', made.composedBy), refIds: made.refIds };
  }
  /** Records of the traveller's own year, leaving out the claim on trial. */
  private eraRecords(r: Round) {
    return records(this.d.repo.catalog).filter((e) => e.id !== r.case.centralClaimId && inEra(e, r.case.originYear));
  }

  private charge(r: Round) { r.spentMs = Math.min(r.durationMs, r.spentMs + PENALTY_MS); }

  async crossCheck(id: string, clueId: string): Promise<T.CrossCheckResponse> {
    const r = this.rounds.get(id);
    this.mustBeOpen(r);
    return this.held(r, async () => {
      this.mustBeOpen(r);
      const held = r.clues.find((c) => c.clue.id === clueId);
      if (!held) throw badRequest('That clue card is not in this case file.');
      if (!held.check) {
        held.check = this.judge(r, held.refIds);
        this.charge(r);
      }
      return { ...held.check, remainingMs: this.remaining(r) };
    });
  }
  private judge(r: Round, refIds: string[]) {
    const { catalog } = this.d.repo;
    const { centralClaimId, papersStart, papersEnd } = r.case;
    const behind = refIds.map((x) => catalog.item(x)).filter((x) => x?.type === 'record' && x.id !== centralClaimId);
    // The same reply whether the claim is a record or a rumour, so the reply cannot give its label away.
    if (!behind.length && refIds.includes(centralClaimId)) return { verdict: 'unsupported' as const, message: SEALED };
    const verdict = !behind.length ? 'unsupported' as const
      : behind.every((x) => x!.eraStart <= papersEnd && x!.eraEnd >= papersStart) ? 'fits' as const : 'conflicts' as const;
    return { verdict, message: pick(VERDICTS[verdict], this.d.rng) };
  }

  async hint(id: string): Promise<T.HintResponse> {
    const r = this.rounds.get(id);
    this.mustBeOpen(r);
    const { rng, ai } = this.d;
    return this.held(r, async () => {
      this.mustBeOpen(r);
      const fromClues = new Set(r.clues.flatMap((c) => c.refIds));
      const span = (e: T.RecordEntry) => e.eraEnd - e.eraStart;
      // Narrow windows say most about the era. One known fact plus one new one makes the best riddle.
      const evidence = this.eraRecords(r).filter((e) => !revealsYear(e.recall) && !r.hinted.has(e.id)).sort((a, b) => span(a) - span(b));
      const known = evidence.find((e) => fromClues.has(e.id));
      const fresh = evidence.filter((e) => !fromClues.has(e.id)).slice(0, 6);
      const chosen = [...(known ? [known] : []), ...shuffle(fresh, rng)].slice(0, 2);
      // A declined riddle costs nothing: nothing was given.
      if (chosen.length < 2) return { status: 'declined', text: pick(BETAL_DECLINES, rng), composedBy: 'rules', remainingMs: this.remaining(r) };
      const { text, composedBy } = await ai.riddle(chosen);
      chosen.forEach((e) => r.hinted.add(e.id));
      this.charge(r);
      return { status: 'riddle', text, composedBy, remainingMs: this.remaining(r) };
    });
  }

  /** Any number of submits, at once or later, give one node and one result. */
  submit(id: string, s: T.OfficerSubmission): Promise<T.OfficerResult> {
    const r = this.rounds.get(id);
    if (r.result) return r.result;
    if (r.state === 'created') throw notStarted();
    this.stop(r);
    const result = r.queue.then(() => this.finish(r, s));
    r.result = result;
    // If saving failed, the player may try again. The node id stays the same, so a retry cannot duplicate it.
    result.catch(() => { r.result = undefined; });
    return result;
  }
  private async finish(r: Round, s: T.OfficerSubmission): Promise<T.OfficerResult> {
    const { repo, now } = this.d;
    const central = { ...reveal(repo.catalog.item(r.case.centralClaimId)!), claimText: r.case.claimText };
    const belief = beliefFrom(s.verdict, s.confidence);
    const eraErrorYears = Math.abs(s.eraGuess - r.case.originYear);
    const score = scoreOfficer({
      eraErrorYears, questionsAsked: r.clues.length, remainingMs: this.remaining(r), durationMs: r.durationMs,
      belief, fictionScore: central.fictionScore,
    });
    const node: T.MemoryNode = {
      id: r.nodeId, caseId: r.case.id, fictionScore: central.fictionScore, belief, confidence: s.confidence, feeling: s.feeling,
      mode: 'officer', eraErrorYears, questionsAsked: r.clues.length, score: score.total, isDemo: false, createdAt: new Date(now()).toISOString(),
    };
    await repo.addNode(node);
    const result: T.OfficerResult = {
      node: atlasNode(node, repo.catalog)!, score, originYear: r.case.originYear, eraGuess: s.eraGuess,
      brier: brierOf(belief, central.fictionScore), central,
      clues: r.clues.map(({ clue, refIds }) => ({ clue, items: refIds.map((x) => reveal(repo.catalog.item(x)!)) })),
    };
    r.done = { result, verdict: s.verdict };
    return result;
  }

  verdict(id: string): Promise<T.ExaminerVerdict> {
    const r = this.rounds.get(id);
    if (!r.done) throw new HttpError(409, 'bad_request', 'The Examiner only comments on finished rounds. Submit your answer first.');
    const { result: { node, brier }, verdict } = r.done;
    const facts: ExaminerFacts = {
      eraErrorYears: node.eraErrorYears!, questionsAsked: node.questionsAsked, confidencePercent: Math.round(node.confidence * 100),
      verdict, fictionPercent: Math.round(node.fictionScore * 100), brier: Math.round(brier * 100) / 100, score: node.score, feeling: node.feeling,
    };
    return (r.examined ??= this.d.ai.examine(facts));
  }
}

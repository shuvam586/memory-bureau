// The Traveller round: five questions, one true answer each for the traveller's year.
import { randomBytes } from 'node:crypto';
import type * as T from '../shared/types.ts';
import { beliefFrom, brierOf, scoreTraveller } from '../shared/scoring.ts';
import { atlasNode, inEra, newId, records, reveal, RoundStore, sharedTopics, type Deps } from './cases.ts';
import { badRequest } from './errors.ts';
import type { Catalog } from './repo.ts';
import { hasContactDetails, revealsYear, shuffle, tidy } from './text.ts';

const QUESTIONS = 5;
/** A wrong answer's window must miss the origin year by more than this, so no option is arguably right. */
export const CLEAR_YEARS = 4;
const GRACE_MS = 5000;
/** The final question is untimed and arrives in the same request as the answers, so it gets its own generous allowance. */
export const WRAP_UP_MS = 5 * 60_000;

interface Option { id: string; entry: T.LibraryEntry }
interface Built { question: T.QuestionEntry; right: T.RecordEntry; options: Option[] }
interface Round {
  id: string; case: T.CaseEntry; built: Built[]; deadline: number; nodeId: string; testimonyId: string;
  result?: Promise<T.TravellerResult>;
}

const same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const clearlyOutside = (e: T.LibraryEntry, year: number) => e.eraEnd < year - CLEAR_YEARS || e.eraStart > year + CLEAR_YEARS;

/** Five questions with four options each, or null when the file is too thin for this case. */
export function buildQuestions(c: T.CaseEntry, catalog: Catalog, rng: () => number, testimonies: T.Testimony[] = []): Built[] | null {
  const facts = records(catalog).filter((e) => e.id !== c.centralClaimId && inEra(e, c.originYear) && !revealsYear(e.recall));
  const wrongPool = catalog.library.filter((e) => e.id !== c.centralClaimId && !revealsYear(e.recall)
    && (e.type === 'rumour' ? e.fictionScore >= 0.5 : clearlyOutside(e, c.originYear)));
  // Pairs an author already judged to be question and answer come first.
  const paired = new Set(testimonies.flatMap((t) => t.answers.flatMap((a) => a.refIds.map((r) => `${a.questionId} ${r}`))));
  const usedRight = new Set<string>();
  const wrongUse = new Map<string, number>();
  const perCategory = new Map<T.Category, number>();
  const built: Built[] = [];
  const waiting = shuffle(catalog.questions, rng);

  const wrongFor = (q: T.QuestionEntry, right: T.RecordEntry): T.LibraryEntry[] => {
    const ranked = shuffle(wrongPool, rng)
      .map((e) => ({ e, fit: (sharedTopics(e.topics, q.topics) ? 3 : e.category === q.category ? 1 : 0) - (wrongUse.get(e.id) ?? 0) }))
      .sort((a, b) => b.fit - a.fit);
    const chosen: T.LibraryEntry[] = [];
    const seen = new Set([same(right.recall)]);
    for (const { e } of ranked) {
      if (chosen.length === 3) break;
      if (seen.has(same(e.recall)) || (e.type === 'rumour' && chosen.some((x) => x.type === 'rumour'))) continue;
      seen.add(same(e.recall));
      chosen.push(e);
    }
    return chosen;
  };

  while (built.length < QUESTIONS && waiting.length) {
    // Spread the five across the four categories where the file allows it.
    waiting.sort((a, b) => (perCategory.get(a.category) ?? 0) - (perCategory.get(b.category) ?? 0));
    const q = waiting.shift()!;
    const right = shuffle(facts, rng).filter((e) => !usedRight.has(e.id) && sharedTopics(e.topics, q.topics) > 0)
      .map((e) => ({ e, fit: (paired.has(`${q.id} ${e.id}`) ? 4 : 0) + sharedTopics(e.topics, q.topics) + (e.category === q.category ? 1.5 : 0) }))
      .sort((a, b) => b.fit - a.fit)[0]?.e;
    if (!right) continue;
    const wrong = wrongFor(q, right);
    if (wrong.length < 3) continue;
    usedRight.add(right.id);
    wrong.forEach((e) => wrongUse.set(e.id, (wrongUse.get(e.id) ?? 0) + 1));
    perCategory.set(q.category, (perCategory.get(q.category) ?? 0) + 1);
    built.push({ question: q, right, options: shuffle([right, ...wrong], rng).map((entry) => ({ id: randomBytes(6).toString('hex'), entry })) });
  }
  return built.length === QUESTIONS ? shuffle(built, rng) : null;
}

const FILED = 'Your answers are filed. After 12 hours they may turn up in another officer\'s case, stamped as a player\'s.';

export class Traveller {
  private rounds: RoundStore<Round>;
  private d: Deps;
  constructor(d: Deps) { this.d = d; this.rounds = new RoundStore(d.now); }

  async create(extendedTime: boolean): Promise<T.TravellerRound> {
    const { repo, rng, now, dealer } = this.d;
    const { catalog } = repo;
    const tried = new Set<string>();
    let chosen: T.CaseEntry, built: Built[] | null;
    do { // a case whose era is thinly documented is passed over; the dealer refuses once none are left
      chosen = dealer.deal(catalog.cases.filter((c) => !tried.has(c.id)));
      tried.add(chosen.id);
      built = buildQuestions(chosen, catalog, rng, await repo.eligibleTestimonies(chosen.id));
    } while (!built);
    const persona = catalog.persona(chosen.personaId)!;
    const stretch = extendedTime ? 1.5 : 1;
    const memoriseMs = 12_000 * stretch, durationMs = 60_000 * stretch;
    const r = this.rounds.add({
      id: newId('t'), case: chosen, built, nodeId: newId('n'), testimonyId: newId('w'),
      deadline: now() + memoriseMs + durationMs + GRACE_MS + WRAP_UP_MS,
    });
    // Three answers and the claim go on the card. The other two questions need a feel for the year.
    const remembered = shuffle(built, rng).slice(0, 3).map((b) => b.right.recall);
    return {
      roundId: r.id, originYear: chosen.originYear,
      persona: { id: persona.id, name: persona.name, role: persona.role, speculative: !!persona.speculative },
      dossier: [`It is ${chosen.originYear}. You are ${persona.name}.`, ...shuffle([...remembered, chosen.claimText], rng)],
      claimText: chosen.claimText, memoriseMs, durationMs,
      questions: built.map((b) => ({
        questionId: b.question.id, text: b.question.text, category: b.question.category,
        options: b.options.map((o) => ({ id: o.id, text: o.entry.recall })),
      })),
    };
  }

  async submit(id: string, s: T.TravellerSubmission): Promise<T.TravellerResult> {
    const r = this.rounds.get(id);
    if (r.result) return r.result;
    const seen = new Set<string>();
    for (const a of s.answers) {
      const b = r.built.find((x) => x.question.id === a.questionId);
      if (!b || seen.has(a.questionId) || !b.options.some((o) => o.id === a.optionId)) {
        throw badRequest('One of those answers does not belong to this interview. Start a new crossing if this keeps happening.');
      }
      seen.add(a.questionId);
    }
    const late = this.d.now() > r.deadline;
    const result = this.finish(r, late ? { ...s, answers: [] } : s, late);
    r.result = result;
    result.catch(() => { r.result = undefined; });
    return result;
  }

  private async finish(r: Round, s: T.TravellerSubmission, late: boolean): Promise<T.TravellerResult> {
    const { repo, now } = this.d;
    const central = { ...reveal(repo.catalog.item(r.case.centralClaimId)!), claimText: r.case.claimText };
    const belief = beliefFrom(s.verdict, s.confidence);
    const picks = r.built.map((b) => {
      const optionId = s.answers.find((a) => a.questionId === b.question.id)?.optionId;
      return { b, entry: b.options.find((o) => o.id === optionId)?.entry };
    });
    const correct = picks.filter((p) => p.entry === p.b.right).length;
    const score = scoreTraveller({ correct, asked: r.built.length, belief, fictionScore: central.fictionScore });
    const node: T.MemoryNode = {
      id: r.nodeId, caseId: r.case.id, fictionScore: central.fictionScore, belief, confidence: s.confidence, feeling: s.feeling,
      mode: 'traveller', eraErrorYears: null, questionsAsked: s.answers.length, score: score.total, isDemo: false,
      createdAt: new Date(now()).toISOString(),
    };
    await repo.addNode(node);
    // The node is the result. A testimony that cannot be saved must not undo it.
    const testimony = await this.file(r, picks, correct, s.statement, late).catch((e: Error): T.TravellerResult['testimony'] => {
      console.warn(`[traveller] testimony not saved: ${e.name}`);
      return { status: 'notSaved', message: 'Your score is safe, but the testimony could not be filed. Nothing was kept.' };
    });
    return {
      node: atlasNode(node, repo.catalog)!, score, brier: brierOf(belief, central.fictionScore), central,
      answers: picks.map(({ b, entry }) => ({
        questionText: b.question.text, chosen: entry?.recall ?? null, correct: entry === b.right, right: b.right.recall, item: reveal(b.right),
      })),
      testimony,
    };
  }

  private async file(r: Round, picks: { b: Built; entry?: T.LibraryEntry }[], correct: number, note: string | undefined, late: boolean,
  ): Promise<T.TravellerResult['testimony']> {
    const { repo, ai, now } = this.d;
    if (late) return { status: 'notSaved', message: 'The crossing window closed before your answers arrived, so they were not counted or filed.' };
    // Future officers must be able to place this traveller, so a mostly wrong file is not passed on.
    if (correct < 3) return { status: 'notSaved', message: 'Fewer than 3 answers matched your year, so this testimony is too blurred to pass to an officer. Nothing was filed.' };
    const base: T.Testimony = {
      id: r.testimonyId, caseId: r.case.id, originYear: r.case.originYear, origin: 'player', status: 'approved', createdAt: new Date(now()).toISOString(),
      answers: picks.flatMap(({ b, entry }) => (entry ? [{ questionId: b.question.id, text: entry.recall, refIds: [entry.id] }] : [])),
    };
    const statement = tidy(note ?? '');
    if (!statement) { await repo.addTestimony(base); return { status: 'approved', message: FILED }; }
    const ruling = hasContactDetails(statement) ? 'rejected' : await ai.moderate(statement);
    if (ruling === 'rejected') {
      await repo.addTestimony(base);
      return { status: 'approved', message: `${FILED} Your note was not accepted and has not been kept.` };
    }
    await repo.addTestimony({ ...base, statement, status: ruling });
    if (ruling === 'approved') return { status: 'approved', message: `${FILED} Your note was reviewed by Claude and is filed with them.` };
    return { status: 'pending', message: ai.enabled
      ? 'The reviewer could not decide about your note, so your testimony is on hold. It will not be shown to other players, and is deleted after 7 days.'
      : 'No reviewer is on duty here, so your testimony and its note are on hold. They will not be shown to other players, and are deleted after 7 days.' };
  }
}

// The Officer round: ten questions dealt, up to eight asked, one guess at the year. Nothing here leaks the year before the guess.
import type * as T from '../shared/types.ts';
import { MAX_ASKS, QUESTIONS_DEALT } from '../shared/types.ts';
import { scoreOfficer } from '../shared/scoring.ts';
import { reconstructRules } from './ai.ts';
import { inEra, newId, records, reveal, RoundStore, sharedTopics, type Deps } from './cases.ts';
import { badRequest, HttpError, roundClosed } from './errors.ts';
import type { Catalog } from './repo.ts';
import { revealsYear, shuffle } from './text.ts';

interface Told { text: string; stamp: T.OfficerAnswer['stamp']; refIds: string[] }
/** Where a dealt question's answer comes from: stored testimony, or records of the era to rebuild one from. */
export interface Dealt { question: T.QuestionEntry; told?: Told; evidence: T.RecordEntry[] }
interface Held { answer: T.OfficerAnswer; refIds: string[] }
interface Round {
  id: string; case: T.CaseEntry; persona: T.PersonaEntry; dealt: Map<string, Dealt>;
  /** In the order asked. A question is entered before its answer is ready, so no burst can pass the limit. */
  asked: Map<string, Promise<Held>>;
  result?: Promise<T.OfficerResult>;
}

/** What a question costs the deal, on top of 1 for each already dealt from its category. */
const COST = { told: 0, rebuilt: 1.5, toldAgain: 4 };
/** False memories mislead about the year, which is fun twice. */
const MAX_RUMOURS = 2;
/** Records offered to Claude for one answer. */
const MAX_EVIDENCE = 5;

/** Ten answerable questions, or null when the file is too thin for this case. */
export function dealQuestions(c: T.CaseEntry, catalog: Catalog, rng: () => number, testimonies: T.Testimony[] = []): Dealt[] | null {
  const era = shuffle(records(catalog), rng).filter((e) => inEra(e, c.originYear) && !revealsYear(e.recall));
  const files = shuffle(testimonies, rng);
  const waiting = shuffle(catalog.questions, rng).map((question) => ({
    question,
    told: files.flatMap((t) => t.answers.filter((a) => a.questionId === question.id && !revealsYear(a.text)).map((a): Told => ({
      text: a.text, stamp: t.origin === 'authored' ? 'testimony' : t.origin, refIds: a.refIds.filter((x) => catalog.item(x)),
    }))).filter((a) => a.refIds.length),
    era: era.filter((e) => sharedTopics(e.topics, question.topics) > 0)
      .map((e) => ({ e, fit: sharedTopics(e.topics, question.topics) + (e.category === question.category ? 1.5 : 0) }))
      .sort((a, b) => b.fit - a.fit || (a.e.eraEnd - a.e.eraStart) - (b.e.eraEnd - b.e.eraStart)).map((x) => x.e),
  }));
  const isRumour = (a?: Told) => !!a?.refIds.some((x) => catalog.item(x)?.type === 'rumour');
  let rumours = 0;
  const used = new Set<string>(), texts = new Set<string>();
  const perCategory = new Map<T.Category, number>();
  const dealt: (Dealt & { spare: T.RecordEntry[] })[] = [];

  while (dealt.length < QUESTIONS_DEALT) {
    let best: { cost: number; at: number; told?: Told; record?: T.RecordEntry } | undefined;
    for (const [at, w] of waiting.entries()) {
      const fresh = w.told.filter((a) => !texts.has(a.text));
      const told = fresh.find((a) => !a.refIds.some((x) => used.has(x)) && (rumours < MAX_RUMOURS || !isRumour(a)));
      const record = told ? undefined : w.era.find((e) => !used.has(e.id) && !texts.has(e.recall));
      if (!told && !record && !fresh.length) continue;
      const cost = (perCategory.get(w.question.category) ?? 0) + (told ? COST.told : record ? COST.rebuilt : COST.toldAgain);
      if (!best || cost < best.cost) best = { cost, at, told: told ?? (record ? undefined : fresh[0]), record };
    }
    if (!best) return null;
    const { at, told, record } = best;
    const { question, era: spare } = waiting.splice(at, 1)[0]!;
    (told ? told.refIds : [record!.id]).forEach((x) => used.add(x));
    if (isRumour(told)) rumours++;
    texts.add(told ? told.text : record!.recall);
    perCategory.set(question.category, (perCategory.get(question.category) ?? 0) + 1);
    dealt.push({ question, told, evidence: record ? [record] : [], spare });
  }
  // Spare records give Claude more to work with. Each goes to one question only, so no two answers can share one.
  for (const d of dealt) if (!d.told) for (const e of d.spare) {
    if (d.evidence.length === MAX_EVIDENCE) break;
    if (!used.has(e.id)) { used.add(e.id); d.evidence.push(e); }
  }
  return shuffle(dealt.map(({ question, told, evidence }) => ({ question, told, evidence })), rng);
}

export class Officer {
  private rounds: RoundStore<Round>;
  private d: Deps;
  constructor(d: Deps) { this.d = d; this.rounds = new RoundStore(d.now); }

  async create(): Promise<T.OfficerRound> {
    const { repo, dealer, rng } = this.d;
    const { catalog } = repo;
    const tried = new Set<string>();
    let chosen: T.CaseEntry, dealt: Dealt[] | null;
    do { // a case with too few answers is passed over; the dealer refuses once none are left
      chosen = dealer.deal(catalog.cases.filter((c) => !tried.has(c.id)));
      tried.add(chosen.id);
      dealt = dealQuestions(chosen, catalog, rng, await repo.eligibleTestimonies(chosen.id));
    } while (!dealt);
    const persona = catalog.persona(chosen.personaId)!;
    const r = this.rounds.add({
      id: newId('r'), case: chosen, persona, dealt: new Map(dealt.map((d) => [d.question.id, d])), asked: new Map(),
    });
    return {
      roundId: r.id, caseNo: `BTI/2035/${String(1 + Math.floor(rng() * 9999)).padStart(4, '0')}`,
      persona: { id: persona.id, name: persona.name, role: persona.role, speculative: !!persona.speculative },
      note: chosen.note, questions: dealt.map(({ question: q }) => ({ id: q.id, text: q.text, category: q.category })),
    };
  }

  async ask(id: string, questionId: string): Promise<T.AskResponse> {
    const r = this.rounds.get(id);
    const d = r.dealt.get(questionId);
    if (!d) throw badRequest('That question is not on this traveller\'s form. Pick one of the ten.');
    let held = r.asked.get(questionId);
    if (!held) {
      if (r.result) throw roundClosed('You have named the year, so questioning is over. Open a new case.');
      if (r.asked.size >= MAX_ASKS) throw roundClosed(`That is all ${MAX_ASKS} questions. Name the year.`);
      held = this.answer(r, d);
      r.asked.set(questionId, held);
    }
    const { answer } = await held;
    return { answer, asked: r.asked.size };
  }
  private async answer(r: Round, { question: q, told, evidence }: Dealt): Promise<Held> {
    const base = { questionId: q.id, questionText: q.text, category: q.category };
    if (told) {
      const { text, stamp, refIds } = told;
      return { answer: { ...base, text, stamp, ...(stamp === 'reconstructed' ? { composedBy: 'rules' } : {}) }, refIds };
    }
    // Claude may find the records too thin. The question was dealt as answerable, so the rules then speak for it.
    const made = await this.d.ai.reconstruct(r.persona, q, evidence) ?? reconstructRules(evidence)!;
    return { answer: { ...base, text: made.text, stamp: 'reconstructed', composedBy: made.composedBy }, refIds: made.refIds };
  }

  /** The first guess stands. Any other, at once or later, gets the same result. */
  async guess(id: string, year: number): Promise<T.OfficerResult> {
    const r = this.rounds.get(id);
    if (!r.result && !r.asked.size) throw new HttpError(409, 'bad_request', 'Ask the traveller at least one question before you name a year.');
    return (r.result ??= this.finish(r, year));
  }
  private async finish(r: Round, guess: number): Promise<T.OfficerResult> {
    const { catalog } = this.d.repo;
    const held = await Promise.all(r.asked.values());
    const errorYears = Math.abs(guess - r.case.originYear);
    return {
      roundId: r.id, originYear: r.case.originYear, guess, errorYears, asked: held.length,
      score: scoreOfficer({ errorYears, asked: held.length }),
      answers: held.map(({ answer, refIds }) => ({
        answer, items: refIds.map((x) => { const e = catalog.item(x)!; return { ...reveal(e), eraStart: e.eraStart, eraEnd: e.eraEnd }; }),
      })),
    };
  }
}

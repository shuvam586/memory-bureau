import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_ASKS, QUESTIONS_DEALT, type OfficerResult, type OfficerRound } from '../shared/types.ts';
import { Ai } from '../server/ai.ts';
import { dealQuestions } from '../server/officer.ts';
import { Catalog } from '../server/repo.ts';
import { seedData } from '../server/seedData.ts';
import { revealsYear } from '../server/text.ts';
import { cases, Clock, fakeClaude, rngFrom, seed, serve } from './server-fixture.ts';

vi.spyOn(console, 'warn').mockImplementation(() => {});
let s: Awaited<ReturnType<typeof serve>>;
afterEach(() => s?.stop());
const ask = (r: OfficerRound, questionId: string) => s.call(`/rounds/${r.roundId}/ask`, { questionId });
const guess = (r: OfficerRound, year: number) => s.call(`/rounds/${r.roundId}/guess`, { year });
const ids = (r: OfficerRound) => r.questions.map((q) => q.id);
/** Opens rounds until one holds the question. */
const openWith = async (questionId: string, caseId?: string) => {
  for (let i = 0; i < 30; i++) { const r = await s.open(caseId); if (ids(r).includes(questionId)) return r; }
  throw new Error(`${questionId} never dealt`);
};

describe('dealing', () => {
  it('deals ten different questions, over all four categories, all answerable', async () => {
    s = await serve();
    const res = await s.call('/rounds', {});
    expect(res.status).toBe(201);
    const r = res.body as OfficerRound;
    expect(new Set(ids(r)).size).toBe(QUESTIONS_DEALT);
    expect(new Set(r.questions.map((q) => q.category)).size).toBe(4);
    expect(ids(r)).not.toContain('q-books'); // nothing on file
    expect(r).toMatchObject({ caseNo: expect.stringMatching(/^BTI\/2035\/\d{4}$/), persona: { name: 'Asha Test' }, note: expect.any(String) });
  });
  it('passes over a case that cannot fill ten, and says so when none can', async () => {
    const thin = { ...cases[0]!, id: 'case-thin', originYear: 2030, note: 'Almost transparent.' };
    s = await serve({ data: { ...seed, entries: [...seed.entries, thin] } });
    for (let i = 0; i < 12; i++) expect((await s.call('/rounds', {})).body.note).not.toBe(thin.note);
    await s.stop();
    s = await serve({ data: { ...seed, entries: [...seed.entries.filter((e) => (e as { type: string }).type !== 'case'), thin], demoNodes: [] } });
    expect((await s.call('/rounds', {})).status).toBe(503);
  });
  it('deals every real case ten questions that rest on different evidence', () => {
    const catalog = new Catalog(seedData.entries);
    const at = Date.now();
    for (const c of catalog.cases) for (let n = 0; n < 15; n++) {
      const files = seedData.testimonies.filter((t) => t.caseId === c.id).map((t) => ({ ...t, createdAt: new Date(at).toISOString() }));
      const dealt = dealQuestions(c, catalog, rngFrom(n), files);
      expect(dealt, c.id).toHaveLength(QUESTIONS_DEALT);
      expect(new Set(dealt!.map((d) => d.question.id)).size).toBe(QUESTIONS_DEALT);
      const perCategory = new Map<string, number>();
      for (const { question: { category } } of dealt!) perCategory.set(category, (perCategory.get(category) ?? 0) + 1);
      expect(perCategory.size, c.id).toBe(4);
      expect(Math.max(...perCategory.values()), c.id).toBeLessThanOrEqual(4);
      const texts = dealt!.map((d) => d.told?.text ?? d.evidence[0]!.recall);
      expect(new Set(texts).size, c.id).toBe(QUESTIONS_DEALT);
      for (const t of texts) expect(revealsYear(t), t).toBe(false);
      const refs = dealt!.flatMap((d) => d.told?.refIds ?? d.evidence.map((e) => e.id));
      expect(new Set(refs).size, c.id).toBe(refs.length);
      expect(dealt!.filter((d) => d.told).length, c.id).toBeGreaterThanOrEqual(5);
      for (const d of dealt!) for (const e of d.evidence) expect(e.eraStart <= c.originYear && c.originYear <= e.eraEnd, e.id).toBe(true);
    }
  });
});

describe('asking', () => {
  it('answers from testimony first, and from a record of the era where there is none', async () => {
    s = await serve();
    const r = await openWith('q-money');
    expect((await ask(r, 'q-money')).body).toEqual({ asked: 1, answer: {
      questionId: 'q-money', questionText: 'What do you remember about money?', category: 'everyday', text: 'I counted my change twice.', stamp: 'testimony',
    } });
    const p = await openWith('q-phone');
    expect((await ask(p, 'q-phone')).body.answer).toMatchObject({ stamp: 'reconstructed', composedBy: 'rules', text: 'I still have the mid phone thing in a drawer.' });
  });
  it('gives the same answer again without counting it, even once all eight are spent or the year is named', async () => {
    s = await serve();
    const r = await s.open();
    const first = (await ask(r, ids(r)[0]!)).body;
    expect((await ask(r, ids(r)[0]!)).body).toEqual(first);
    for (const q of ids(r).slice(1, MAX_ASKS)) await ask(r, q);
    expect((await ask(r, ids(r)[0]!)).body).toEqual({ ...first, asked: MAX_ASKS });
    await guess(r, 1984);
    expect((await ask(r, ids(r)[0]!)).body).toEqual({ ...first, asked: MAX_ASKS });
  });
  it('refuses questions that were not dealt', async () => {
    s = await serve();
    const r = await s.open();
    for (const q of ['q-books', 'q-nope', 'rec-money-mid']) expect(await ask(r, q)).toMatchObject({ status: 400, body: { code: 'bad_request' } });
    expect((await ask(r, ids(r)[0]!)).body.asked).toBe(1);
  });
  it('stops at eight, one at a time', async () => {
    s = await serve();
    const r = await s.open();
    for (const [i, q] of ids(r).slice(0, MAX_ASKS).entries()) expect((await ask(r, q)).body.asked).toBe(i + 1);
    for (const q of ids(r).slice(MAX_ASKS)) expect(await ask(r, q)).toMatchObject({ status: 409, body: { code: 'round_closed' } });
  });
  it('stops at eight however many arrive at once, and counts doubles once', async () => {
    const slow = { beta: { messages: { create: async () => { await new Promise((f) => setTimeout(f, 20)); throw new Error('down'); } } } };
    s = await serve({ ai: new Ai({ client: slow as never }) });
    const r = await s.open();
    const all = await Promise.all([...ids(r), ...ids(r)].map((q) => ask(r, q)));
    expect(all.filter((x) => x.status === 200)).toHaveLength(MAX_ASKS * 2);
    expect(all.filter((x) => x.status === 409)).toHaveLength(4);
    expect((await guess(r, 1984)).body).toMatchObject({ asked: MAX_ASKS });
  });
  it('calls Claude once for a question asked twice at once', async () => {
    const { client, create } = fakeClaude({ json: { canAnswer: true, text: 'The telephone lived in the hall and we dressed for it.', usedIds: ['rec-phone-mid'] } });
    s = await serve({ ai: new Ai({ client }) });
    const r = await openWith('q-phone');
    expect(create).not.toHaveBeenCalled(); // nothing is written before it is asked for
    const [a, b] = await Promise.all([ask(r, 'q-phone'), ask(r, 'q-phone')]);
    expect(a!.body).toEqual(b!.body);
    expect(a!.body).toMatchObject({ asked: 1, answer: { stamp: 'reconstructed', composedBy: 'claude', text: expect.stringMatching(/hall/) } });
    expect(create).toHaveBeenCalledTimes(1);
  });
  it.each([
    ['fails', { error: new Error('503') }], ['cannot answer', { json: { canAnswer: false, text: '', usedIds: [] } }],
    ['names the year', { json: { canAnswer: true, text: 'It was 1983, by telephone.', usedIds: ['rec-phone-mid'] } }],
  ])('still answers, by the rules, when Claude %s', async (_n, reply) => {
    s = await serve({ ai: new Ai({ client: fakeClaude(reply).client }) });
    const r = await openWith('q-phone');
    expect((await ask(r, 'q-phone')).body.answer).toMatchObject({ composedBy: 'rules', text: 'I still have the mid phone thing in a drawer.' });
  });
  it('stamps a player testimony as a player\'s, only once it is approved and 12 hours old', async () => {
    const clock = new Clock();
    s = await serve({ clock, data: { ...seed, testimonies: [] } });
    const add = (id: string, status: 'approved' | 'pending', questionId: string) => s.repo.addTestimony({
      id, caseId: 'case-fiction', originYear: 1983, origin: 'player', status, createdAt: new Date(clock.now()).toISOString(),
      answers: [{ questionId, text: `A stranger wrote ${id}.`, refIds: ['rec-money-mid'] }],
    });
    await add('one', 'approved', 'q-money');
    await add('two', 'pending', 'q-food');
    clock.tick(11 * 3_600_000);
    expect((await ask(await openWith('q-money', 'case-fiction'), 'q-money')).body.answer.stamp).toBe('reconstructed');
    clock.tick(2 * 3_600_000);
    expect((await ask(await openWith('q-money', 'case-fiction'), 'q-money')).body.answer).toMatchObject({ stamp: 'player', text: 'A stranger wrote one.' });
    expect((await ask(await openWith('q-food', 'case-fiction'), 'q-food')).body.answer.stamp).toBe('reconstructed');
  });
  it('skips testimony that names a year or rests on nothing we hold', () => {
    const catalog = new Catalog(seed.entries);
    const t = (text: string, refIds: string[]) => [{
      id: 't', caseId: 'case-fiction', originYear: 1983, origin: 'authored' as const, status: 'approved' as const, createdAt: '2035-01-01T00:00:00.000Z',
      answers: [{ questionId: 'q-claim', text, refIds }],
    }];
    const dealtClaim = (files: ReturnType<typeof t>) => Array.from({ length: 20 }, (_, n) => dealQuestions(cases[0]!, catalog, rngFrom(n), files)!)
      .some((d) => d.some((x) => x.question.id === 'q-claim'));
    expect(dealtClaim(t('The one with the eyewear.', ['rum-monocle']))).toBe(true);
    expect(dealtClaim(t('It was 1983 and he had eyewear.', ['rum-monocle']))).toBe(false);
    expect(dealtClaim(t('The one with the eyewear.', ['rec-gone']))).toBe(false);
  });
});

describe('guessing', () => {
  it('needs at least one question, and the refusal does not use the guess up', async () => {
    s = await serve();
    const r = await s.open('case-fiction');
    expect(await guess(r, 1983)).toMatchObject({ status: 409, body: { code: 'bad_request', error: expect.stringMatching(/at least one question/) } });
    await ask(r, ids(r)[0]!);
    expect((await guess(r, 1983)).body.score.total).toBe(1000);
  });
  it('gives one result however many guesses arrive, together or later', async () => {
    s = await serve();
    const r = await s.open('case-fiction');
    await ask(r, ids(r)[0]!);
    const many = await Promise.all(Array.from({ length: 6 }, (_, i) => guess(r, 1950 + i)));
    const later = await guess(r, 1983);
    expect(many[0]!.status).toBe(200);
    for (const x of [...many, later]) expect(x.body).toEqual(many[0]!.body);
  });
  it('closes questioning', async () => {
    s = await serve();
    const r = await s.open();
    await ask(r, ids(r)[0]!);
    await guess(r, 1984);
    expect(await ask(r, ids(r)[1]!)).toMatchObject({ status: 409, body: { code: 'round_closed' } });
  });
  it('reveals the year, the score and the dated evidence in the order asked', async () => {
    s = await serve();
    const r = await openWith('q-music', 'case-fiction');
    const order = ['q-music', ...ids(r).filter((q) => q !== 'q-music').slice(0, 3)];
    const answers = [];
    for (const q of order) answers.push((await ask(r, q)).body.answer);
    const out = (await guess(r, 1985)).body as OfficerResult;
    expect(out).toMatchObject({ roundId: r.roundId, originYear: 1983, guess: 1985, errorYears: 2, asked: 4, score: { year: 623, thrift: 125, total: 748 } });
    expect(out.answers.map((a) => a.answer)).toEqual(answers);
    expect(out.answers[0]!.items).toEqual([expect.objectContaining({
      entryId: 'rum-song', kind: 'rumour', actualVersion: expect.any(String), eraStart: 1975, eraEnd: 1990, sources: [expect.anything()],
    })]);
  });
  it('leaves no mark on the Atlas', async () => {
    s = await serve();
    const addNode = vi.spyOn(s.repo, 'addNode');
    const r = await s.open();
    await ask(r, ids(r)[0]!);
    await guess(r, 1984);
    expect(addNode).not.toHaveBeenCalled();
    expect((await s.call('/nodes')).body).toMatchObject({ total: 4, nodes: [{ mode: 'officer' }, {}, {}, {}] }); // older officer marks stay readable
  });
  it('has no clock, but forgets a round after 30 idle minutes', async () => {
    s = await serve();
    const r = await s.open();
    s.clock.tick(29 * 60_000);
    expect((await ask(r, ids(r)[0]!)).status).toBe(200);
    s.clock.tick(29 * 60_000);
    expect((await ask(r, ids(r)[1]!)).status).toBe(200);
    s.clock.tick(31 * 60_000);
    expect(await guess(r, 1984)).toMatchObject({ status: 404, body: { code: 'round_expired' } });
  });
});

describe('secrets before the guess', () => {
  it('holds for every real case: all ten answers, and no year, evidence or case id', async () => {
    s = await serve({ data: seedData, limits: { all: 1e6, rounds: 1e6 } });
    const { catalog } = s.repo;
    const dealt = new Set<string>(), asked = new Map<string, Set<string>>();
    for (let i = 0; i < 400 && (dealt.size < catalog.cases.length || [...asked.values()].some((a) => a.size < QUESTIONS_DEALT)); i++) {
      const r = (await s.call('/rounds', {})).body as OfficerRound;
      const { roundId: _r, caseNo: _c, ...opened } = r; // random, so their digits can look like years
      const c = catalog.cases.find((x) => x.note === opened.note)!;
      dealt.add(c.id);
      const mine = asked.get(c.id) ?? new Set();
      asked.set(c.id, mine);
      const seen: unknown[] = [opened];
      seen.push((await guess(r, 1984)).body); // refused: nothing asked yet
      for (const q of [...ids(r)].sort((a, b) => +mine.has(a) - +mine.has(b))) {
        const { status, body } = await ask(r, q);
        if (status === 200) { mine.add(q); expect(body.answer.text.trim(), q).not.toBe(''); }
        seen.push(body);
      }
      const text = JSON.stringify(seen);
      expect(revealsYear(text), c.id).toBe(false);
      expect(text, c.id).not.toMatch(/originYear|papersStart|claimText|caseId|fictionScore|refIds|entryId|actualVersion|eraStart|eraEnd|"kind"|"sources"|evidence/);
      for (const e of [...catalog.library, ...catalog.cases]) expect(text.includes(`"${e.id}"`), e.id).toBe(false);
      const { body } = await guess(r, 1984);
      expect(body).toMatchObject({ originYear: c.originYear, asked: MAX_ASKS });
      for (const a of body.answers) expect(a.items.length).toBeGreaterThan(0);
    }
    expect(dealt.size).toBe(catalog.cases.length);
  }, 60_000);
});

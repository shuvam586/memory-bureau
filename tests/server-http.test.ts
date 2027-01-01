import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TravellerRound } from '../shared/types.ts';
import { Ai } from '../server/ai.ts';
import { openLocalRepo } from '../server/localRepo.ts';
import { ensureIndexes, mongoRepoFromDb, nodeRow, SEARCH_INDEXES, testimonyRow, textPipeline, toRow, vectorPipeline } from '../server/mongoRepo.ts';
import { Catalog } from '../server/repo.ts';
import { LocalSearch } from '../server/search.ts';
import { seedData } from '../server/seedData.ts';
import { buildQuestions, CLEAR_YEARS, WRAP_UP_MS } from '../server/traveller.ts';
import { seedDatabase } from '../scripts/seed.ts';
import { cases, Clock, fakeClaude, recordsOf, rngFrom, seed, serve, tempDir } from './server-fixture.ts';

vi.spyOn(console, 'warn').mockImplementation(() => {});
vi.spyOn(console, 'log').mockImplementation(() => {});
let s: Awaited<ReturnType<typeof serve>>;
afterEach(() => s?.stop());

describe('traveller', () => {
  const final = { verdict: 'fiction', confidence: 0.7, feeling: 'funny' };
  const start = async () => (await s.call('/traveller', { extendedTime: false })).body as TravellerRound;
  /** In the fixture every right answer is the "mid" record. */
  const rightAnswers = (r: TravellerRound) => r.questions.map((q) => ({ questionId: q.questionId, optionId: q.options.find((o) => / mid /.test(o.text))!.id }));

  it('deals a fair round without the claim\'s label', async () => {
    s = await serve();
    for (let i = 0; i < 10; i++) {
      const r = await start();
      expect(r.questions).toHaveLength(5);
      expect(r.dossier.length).toBeGreaterThanOrEqual(4);
      expect(r.dossier.length).toBeLessThanOrEqual(6);
      expect(r.dossier).toContain(r.claimText);
      const right = r.questions.flatMap((q) => q.options.map((o) => o.text)).filter((t) => / mid /.test(t));
      expect(right).toHaveLength(5);
      expect(right.filter((t) => r.dossier.includes(t))).toHaveLength(3);
      expect(JSON.stringify(r)).not.toMatch(/fictionScore|actualVersion|"kind"|rec-|rum-|refIds|correct/);
    }
  });
  it('scores, files the testimony, and saves once', async () => {
    s = await serve();
    const r = await start();
    const body = { ...final, answers: rightAnswers(r) };
    const [a, b] = await Promise.all([1, 2].map(() => s.call(`/traveller/${r.roundId}/submit`, body)));
    expect(a!.body).toEqual(b!.body);
    expect(a!.body).toMatchObject({ score: { accuracy: 600 }, node: { mode: 'traveller', eraErrorYears: null }, testimony: { status: 'approved' } });
    expect((await s.call('/nodes')).body.total).toBe(5);
    s.clock.tick(13 * 3_600_000);
    const filed = (await s.repo.eligibleTestimonies(a!.body.node.caseId)).filter((t) => t.origin === 'player');
    expect(filed).toHaveLength(1);
    expect(filed[0]!.answers).toHaveLength(5);
  });
  it('accepts missing answers but refuses foreign or doubled ones', async () => {
    s = await serve();
    const r = await start();
    const [first] = rightAnswers(r);
    const send = (answers: unknown) => s.call(`/traveller/${r.roundId}/submit`, { ...final, answers });
    expect((await send([{ ...first, optionId: 'nope' }])).status).toBe(400);
    expect((await send([{ questionId: 'q-other', optionId: first!.optionId }])).status).toBe(400);
    expect((await send([first, first])).status).toBe(400);
    const ok = await send([first]);
    expect(ok.body).toMatchObject({ score: { accuracy: 120 }, testimony: { status: 'notSaved' } });
    expect(ok.body.answers.filter((x: { chosen: string | null }) => x.chosen === null)).toHaveLength(4);
  });
  it('does not count answers that arrive long after the window', async () => {
    s = await serve();
    const r = await start();
    s.clock.tick(77_000 + WRAP_UP_MS + 1);
    expect((await s.call(`/traveller/${r.roundId}/submit`, { ...final, answers: rightAnswers(r) })).body)
      .toMatchObject({ score: { accuracy: 0 }, testimony: { status: 'notSaved' } });
  });
  it.each([
    ['no reviewer', null, 'I kept the ticket.', 'pending', 'I kept the ticket.'],
    ['approved', 'approve', 'I kept the ticket.', 'approved', 'I kept the ticket.'],
    ['rejected', 'reject', 'Something horrid.', 'approved', undefined],
    ['contact details', 'approve', 'Write to me@home.org', 'approved', undefined],
  ])('handles a note: %s', async (_n, decision, statement, status, kept) => {
    const client = decision ? fakeClaude({ json: { decision } }).client : null;
    s = await serve({ ai: new Ai({ client }) });
    const save = vi.spyOn(s.repo, 'addTestimony');
    const r = await start();
    const { body } = await s.call(`/traveller/${r.roundId}/submit`, { ...final, answers: rightAnswers(r), statement });
    expect(body.testimony.status).toBe(status);
    const stored = save.mock.calls[0]![0];
    expect(stored.status).toBe(status);
    expect(stored.statement).toBe(kept);
    if (!client) expect(body.testimony.message).toMatch(/No reviewer/);
  });
});

describe('every real case', () => {
  const catalog = new Catalog(seedData.entries);
  it('gives five valid traveller questions, many times over', () => {
    expect(catalog.problems).toEqual([]);
    for (const c of catalog.cases) for (let n = 0; n < 15; n++) {
      const built = buildQuestions(c, catalog, rngFrom(n), []);
      expect(built, c.id).toHaveLength(5);
      const rights = new Set<string>();
      for (const { question, right, options } of built!) {
        rights.add(right.id);
        expect(options, c.id).toHaveLength(4);
        expect(new Set(options.map((o) => o.id)).size).toBe(4);
        expect(new Set(options.map((o) => o.entry.recall)).size).toBe(4);
        expect(right.topics.some((t) => question.topics.includes(t))).toBe(true);
        for (const { entry: e } of options) {
          expect(e.id).not.toBe(c.centralClaimId);
          if (e === right) expect(e.eraStart <= c.originYear && c.originYear <= e.eraEnd).toBe(true);
          else if (e.type === 'record') expect(e.eraEnd < c.originYear - CLEAR_YEARS || e.eraStart > c.originYear + CLEAR_YEARS, `${c.id} ${e.id}`).toBe(true);
          else expect(e.fictionScore).toBeGreaterThanOrEqual(0.5);
        }
      }
      expect(rights.size).toBe(5);
    }
  });
});

describe('local search', () => {
  const search = new LocalSearch(new Catalog(seedData.entries));
  const meaning = (q: string) => search.library({ q, mode: 'meaning' });
  it.each([
    ['how do you pay for things', 'money'], ['whats for dinner', 'food'], ['do you use email', 'internet'], ['telephne', 'phone'],
    ['moive', 'film'], ['who won the cricket', 'sport'], ['do you watch telly', 'tv'], ['any good books', 'books'],
    ['what did things cost', 'money'], ['how much is the price of a ticket', 'money'],
  ] as const)('%s finds something about %s', (text, topic) => { expect(meaning(text).slice(0, 10).flatMap((m) => m.entry.topics)).toContain(topic); });
  it.each(['asdf qwer zxcv', 'blorp', 'lorem ipsum dolor', '???', 'what'])('%s matches nothing', (text) => { expect(meaning(text)).toEqual([]); });
});

describe('library', () => {
  it('browses, searches three ways with scores, and filters', async () => {
    s = await serve();
    const all = (await s.call('/library')).body;
    expect(all).toMatchObject({ status: 'ok', engine: 'browse', total: recordsOf.length + 2 });
    expect(all.hits[0].score).toBeNull();
    for (const [mode, q] of [['keyword', 'phone'], ['fuzzy', 'phnoe'], ['meaning', 'calling someone on a mobile']]) {
      const { body } = await s.call(`/library?${new URLSearchParams({ q: q!, mode: mode!, type: 'record', category: 'technology' })}`);
      expect(body.engine).toBe('local');
      expect(body.hits.length, mode).toBeGreaterThan(0);
      for (const h of body.hits) { expect(h.score).toBeGreaterThan(0); expect(h.entry).toMatchObject({ type: 'record', category: 'technology' }); }
    }
  });
  it('falls back to browsing, and says so, when search fails', async () => {
    const repo = await openLocalRepo(seed, await tempDir());
    repo.searchLibrary = async () => { throw new Error('down'); };
    s = await serve({ repo });
    const { body } = await s.call('/library?q=phone&category=technology');
    expect(body).toMatchObject({ status: 'searchFailed', engine: 'browse', message: expect.any(String) });
    expect(body.hits.every((h: { score: null; entry: { category: string } }) => h.score === null && h.entry.category === 'technology')).toBe(true);
  });
});

describe('atlas', () => {
  it('returns the newest nodes, bounded, with total and time range', async () => {
    s = await serve();
    const { body } = await s.call('/nodes?limit=2');
    expect(body).toMatchObject({ total: 4, nodes: [{ id: 'demo-0', category: 'culture', originYear: 1983 }, { id: 'demo-1' }] });
    expect(body.to > body.from).toBe(true);
    for (const bad of ['0', '501', 'x', '-1']) expect((await s.call(`/nodes?limit=${bad}`)).body.nodes).toHaveLength(4);
  });
  it('shows one node with its sources, or 404', async () => {
    s = await serve();
    expect((await s.call('/nodes/demo-1')).body).toMatchObject({ personaRole: 'Scorer', actually: expect.any(String), sources: [expect.anything()] });
    expect(await s.call('/nodes/nope')).toMatchObject({ status: 404, body: { code: 'not_found' } });
  });
});

describe('http manners', () => {
  it('answers bad input in the agreed error shape, without internals', async () => {
    s = await serve();
    const { roundId } = await s.open();
    const tries: [string, unknown, number][] = [
      ['/rounds', { minutes: 1 }, 400], ['/rounds', '{bad json', 400], ['/rounds', { pad: 'x'.repeat(11_000) }, 413],
      [`/rounds/${roundId}/ask`, { text: 'food' }, 400], [`/rounds/${roundId}/ask`, { questionId: '__proto__' }, 400], [`/rounds/${roundId}/ask`, {}, 400],
      ...[1939, 2036, 1984.5, '1984', null].map((year): [string, unknown, number] => [`/rounds/${roundId}/guess`, { year }, 400]),
      ['/rounds/nope/ask', { questionId: 'q-food' }, 404], ['/rounds/nope/guess', { year: 1984 }, 404], [`/rounds/${roundId}/submit`, {}, 404], ['/dig', { entryId: 'q-money' }, 404], ['/nowhere', undefined, 404],
    ];
    for (const [path, body, status] of tries) {
      const r = await s.call(path, body);
      expect(r.status, path).toBe(status);
      expect(Object.keys(r.body).sort()).toEqual(['code', 'error']);
      expect(r.body.error).not.toMatch(/node_modules|Error:|\bat \//);
    }
  });
  it('sets security headers and limits each address', async () => {
    s = await serve({ limits: { rounds: 2 } });
    const { headers } = await s.call('/health');
    expect(headers.get('content-security-policy')).toMatch(/default-src 'self'/);
    expect(headers.get('x-powered-by')).toBeNull();
    const codes = [];
    for (let i = 0; i < 3; i++) codes.push((await s.call('/rounds', {})).status);
    expect(codes).toEqual([201, 201, 429]);
    s.clock.tick(61_000);
    expect((await s.call('/rounds', {})).status).toBe(201);
  });
  it('serves the built site for page addresses, but not for missing API paths or assets', async () => {
    const distDir = await tempDir();
    await mkdir(join(distDir, 'assets'));
    await writeFile(join(distDir, 'index.html'), '<p>site</p>');
    s = await serve({ distDir });
    expect(await (await fetch(`${s.base}/atlas`)).text()).toBe('<p>site</p>');
    expect((await fetch(`${s.base}/assets/gone.js`)).status).toBe(404);
    expect((await s.call('/gone')).status).toBe(404);
  });
});

describe('local storage', () => {
  it('drops pending testimonies after 7 days and keeps approved ones', async () => {
    const clock = new Clock(), dir = await tempDir();
    const repo = await openLocalRepo(seed, dir, clock.now);
    const t = (id: string, status: 'pending' | 'approved') => ({
      id, caseId: cases[0]!.id, originYear: 1983, origin: 'player' as const, status, createdAt: new Date(clock.now()).toISOString(),
      answers: [{ questionId: 'q-money', text: 'x', refIds: ['rec-money-mid'] }],
    });
    await repo.addTestimony(t('p', 'pending'));
    await repo.addTestimony(t('a', 'approved'));
    clock.tick(8 * 86_400_000);
    await repo.addTestimony(t('b', 'approved'));
    const { readFile } = await import('node:fs/promises');
    const kept = JSON.parse(await readFile(join(dir, 'testimonies.json'), 'utf8')).map((x: { id: string }) => x.id);
    expect(kept).toEqual(['a', 'b']);
  });
  it('sets an unreadable file aside instead of losing it or refusing to start', async () => {
    const dir = await tempDir();
    await writeFile(join(dir, 'nodes.json'), '[{"id":');
    expect((await (await openLocalRepo(seed, dir)).recentNodes(500)).total).toBe(4);
    expect((await readdir(dir)).some((f) => f.startsWith('nodes.json.unreadable-'))).toBe(true);
  });
  it('refuses to save a malformed node', async () => {
    const repo = await openLocalRepo(seed, await tempDir());
    expect(() => repo.addNode({ id: 'x' } as never)).toThrow();
  });
});

// There is no MongoDB on the build machine. These check the shapes we send, not what a server does with them.
describe('MongoDB shapes', () => {
  const node = { id: 'n1', caseId: 'case-fiction', fictionScore: 1, belief: 0.8, confidence: 0.8, feeling: 'warm', mode: 'officer', eraErrorYears: 1, questionsAsked: 1, score: 1, isDemo: false, createdAt: '2035-01-01T00:00:00.000Z' };
  function fakeDb() {
    const calls: [string, string, ...unknown[]][] = [];
    const rows: Record<string, unknown[]> = { entries: seed.entries.map((e) => toRow(e as { id: string })), memoryNodes: [nodeRow(node)], testimonies: [] };
    const cursor = (list: unknown[]) => { const c = { sort: () => c, limit: () => c, toArray: async () => list }; return c; };
    const collection = (name: string) => new Proxy({}, { get: (_t, method: string) => (...args: unknown[]) => {
      calls.push([name, method, ...args]);
      if (method === 'find') return cursor(rows[name]!);
      if (method === 'aggregate') return cursor([{ _id: 'rec-money-mid', score: 0.9 }, { _id: 'q-money', score: 0.8 }]);
      if (method === 'countDocuments') return Promise.resolve(rows[name]!.length);
      if (method === 'listSearchIndexes') return cursor(SEARCH_INDEXES.map((i) => ({ name: i.name, queryable: true })));
      return Promise.resolve({});
    } });
    return { db: { collection } as never, calls };
  }
  it('stores dates as Date and ids as _id, and rejects invalid rows', () => {
    expect(nodeRow(node)).toMatchObject({ _id: 'n1', createdAt: new Date(node.createdAt) });
    expect(nodeRow(node)).not.toHaveProperty('id');
    expect(() => testimonyRow({ id: 'x' })).toThrow();
  });
  it('expires only pending testimonies, after 7 days', async () => {
    const { db, calls } = fakeDb();
    await ensureIndexes(db);
    expect(calls).toContainEqual(['testimonies', 'createIndex', { createdAt: 1 }, expect.objectContaining({ expireAfterSeconds: 604_800, partialFilterExpression: { status: 'pending' } })]);
    expect(new Set(calls.map((c) => c[0]))).toEqual(new Set(['entries', 'testimonies', 'memoryNodes']));
  });
  it('asks Atlas to embed the text, and shows only library entries', async () => {
    expect(SEARCH_INDEXES[1]!.definition).toMatchObject({ fields: [{ type: 'autoEmbed', modality: 'text', path: 'text', model: 'voyage-4' }, { type: 'filter' }, { type: 'filter' }] });
    expect(vectorPipeline('hi', { type: 'record' }, 5)[0]).toMatchObject({ $vectorSearch: { query: 'hi', path: 'text', limit: 5, filter: { type: 'record' } } });
    expect(JSON.stringify(textPipeline({ q: 'hi', mode: 'fuzzy', category: 'events' }, 50))).toMatch(/"fuzzy".*"category"/);
    const repo = await mongoRepoFromDb(fakeDb().db);
    expect((await repo.searchLibrary({ q: 'cash', mode: 'meaning' })).map((m) => [m.entry.id, m.score])).toEqual([['rec-money-mid', 0.9]]);
    expect(await repo.searchState()).toBe('atlas');
  });
  it('reads eligible testimonies by age and writes a node only once', async () => {
    const { db, calls } = fakeDb();
    const repo = await mongoRepoFromDb(db, { now: () => Date.parse('2035-01-02T00:00:00Z') });
    await repo.eligibleTestimonies('case-fiction');
    expect(calls.at(-1)![2]).toEqual({ caseId: 'case-fiction', status: 'approved', createdAt: { $lt: new Date('2035-01-01T12:00:00Z') } });
    await repo.addNode(node as never);
    expect(calls.at(-1)).toMatchObject(['memoryNodes', 'updateOne', { _id: 'n1' }, { $setOnInsert: { isDemo: false } }, { upsert: true }]);
    expect((await repo.recentNodes(10)).nodes[0]).toMatchObject({ id: 'n1', createdAt: node.createdAt });
  });
  it('seeds only its own rows, by id, and deletes nothing', async () => {
    const { db, calls } = fakeDb();
    await seedDatabase(db, seed);
    expect(new Set(calls.map((c) => c[1]))).toEqual(new Set(['bulkWrite', 'createIndex']));
    const ops = calls.filter((c) => c[1] === 'bulkWrite').flatMap((c) => c[2] as { replaceOne: { filter: { _id: string }; upsert: boolean } }[]);
    expect(ops.every((o) => o.replaceOne.filter._id && o.replaceOne.upsert)).toBe(true);
    await expect(seedDatabase(db, { ...seed, entries: [{ id: 'bad' }] })).rejects.toThrow(/nothing was written/);
  });
});

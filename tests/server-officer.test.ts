import { afterEach, describe, expect, it } from 'vitest';
import { Ai } from '../server/ai.ts';
import { openLocalRepo } from '../server/localRepo.ts';
import { seedData } from '../server/seedData.ts';
import { answer, Clock, fakeClaude, seed, serve, tempDir } from './server-fixture.ts';

let s: Awaited<ReturnType<typeof serve>>;
afterEach(() => s?.stop());

describe('asking', () => {
  it('answers from testimony, by question id and by typed text', async () => {
    s = await serve();
    const r = await s.open();
    const a = (await s.call(`/rounds/${r.roundId}/ask`, { questionId: 'q-money' })).body;
    expect(a).toMatchObject({ status: 'answered', clue: { stamp: 'testimony', text: 'I counted my change twice.' } });
    expect(a.matched).toBeUndefined();
    const typed = (await s.call(`/rounds/${r.roundId}/ask`, { text: 'which songs were you humming' })).body;
    expect(typed).toMatchObject({ status: 'answered', matched: { questionId: 'q-music', engine: 'local' } });
    expect(typed.matched.score).toBeGreaterThan(0);
  });
  it('repeats without charging, and gives the same card back', async () => {
    s = await serve();
    const { roundId } = await s.open();
    const first = (await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-money' })).body;
    const again = (await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-money' })).body;
    expect(again).toMatchObject({ status: 'repeat', clue: { id: first.clue.id }, remainingMs: first.remainingMs });
  });
  it('reconstructs an uncovered answer from a record of the right era, labelled as rules', async () => {
    s = await serve();
    const { roundId } = await s.open();
    const a = (await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-phone' })).body;
    expect(a.clue).toMatchObject({ stamp: 'reconstructed', composedBy: 'rules', text: 'I still have the mid phone thing in a drawer.' });
  });
  it('declines when the era has nothing on the subject, and never uses the claim itself', async () => {
    s = await serve();
    const { roundId } = await s.open('case-real');
    expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-books' })).body.status).toBe('declined');
    expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-film' })).body.status).toBe('declined');
  });
  it('says so when nothing matches, and when search is down', async () => {
    const repo = await openLocalRepo(seed, await tempDir());
    s = await serve({ repo });
    const { roundId } = await s.open();
    expect((await s.call(`/rounds/${roundId}/ask`, { text: 'blorple the snargle' })).body).toMatchObject({ status: 'unmatched', message: expect.stringMatching(/dial/) });
    repo.searchQuestions = async () => { throw new Error('index gone'); };
    const down = (await s.call(`/rounds/${roundId}/ask`, { text: 'what did you eat' })).body;
    expect(down).toMatchObject({ status: 'searchFailed', message: expect.stringMatching(/dials still work/) });
    expect(down.clue).toBeUndefined();
  });
  it('stamps a player testimony as a player\'s, only once it is 12 hours old', async () => {
    const clock = new Clock();
    s = await serve({ clock, data: { ...seed, testimonies: [] } });
    const add = (id: string, status: 'approved' | 'pending', questionId: string) => s.repo.addTestimony({
      id, caseId: 'case-fiction', originYear: 1983, origin: 'player', status, createdAt: new Date(clock.now()).toISOString(),
      answers: [{ questionId, text: 'A stranger wrote this.', refIds: ['rec-money-mid'] }],
    });
    await add('t1', 'approved', 'q-money');
    await add('t2', 'pending', 'q-food');
    clock.tick(11 * 3_600_000);
    const early = await s.open('case-fiction');
    expect((await s.call(`/rounds/${early.roundId}/ask`, { questionId: 'q-money' })).body.clue.stamp).toBe('reconstructed');
    clock.tick(2 * 3_600_000);
    const later = await s.open('case-fiction');
    expect((await s.call(`/rounds/${later.roundId}/ask`, { questionId: 'q-money' })).body.clue).toMatchObject({ stamp: 'player', text: 'A stranger wrote this.' });
    expect((await s.call(`/rounds/${later.roundId}/ask`, { questionId: 'q-food' })).body.clue.stamp).toBe('reconstructed');
  });
});

describe('cross-check', () => {
  const check = async (caseId: string, questionId: string) => {
    const { roundId } = await s.open(caseId);
    const { clue, remainingMs } = (await s.call(`/rounds/${roundId}/ask`, { questionId })).body;
    const c = (await s.call(`/rounds/${roundId}/crosscheck`, { clueId: clue.id })).body;
    expect(remainingMs - c.remainingMs).toBe(10_000);
    return c;
  };
  it('compares the records with the papers', async () => {
    s = await serve();
    expect((await check('case-real', 'q-money')).verdict).toBe('fits');
    expect((await check('case-fiction', 'q-money')).verdict).toBe('conflicts');
    expect((await check('case-real', 'q-music')).verdict).toBe('unsupported');
  });
  it('says exactly the same about the claim whether it is real or fiction', async () => {
    s = await serve();
    const real = await check('case-real', 'q-claim'), fiction = await check('case-fiction', 'q-claim');
    expect({ ...real, remainingMs: 0 }).toEqual({ ...fiction, remainingMs: 0 });
  });
  it('charges once for the same card and refuses unknown cards', async () => {
    s = await serve();
    const { roundId } = await s.open();
    const { clue } = (await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-money' })).body;
    const [a, b] = await Promise.all([1, 2].map(() => s.call(`/rounds/${roundId}/crosscheck`, { clueId: clue.id })));
    expect(a!.body).toEqual(b!.body);
    expect((await s.call(`/rounds/${roundId}/crosscheck`, { clueId: 'c_nope' })).status).toBe(400);
  });
});

describe('the clock', () => {
  it('runs only from start, charges real time, and closes at zero', async () => {
    s = await serve();
    const { roundId } = (await s.call('/rounds', { minutes: 1, extendedTime: true })).body;
    s.clock.tick(20_000);
    expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-money' })).status).toBe(409);
    expect((await s.call(`/rounds/${roundId}/start`, {})).body.remainingMs).toBe(90_000);
    s.clock.tick(30_000);
    expect((await s.call(`/rounds/${roundId}/start`, {})).body.remainingMs).toBe(60_000);
    s.clock.tick(60_000);
    for (const [path, body] of [['ask', { questionId: 'q-money' }], ['ask', { text: 'food' }], ['hint', {}], ['crosscheck', { clueId: 'x' }]] as const) {
      const r = await s.call(`/rounds/${roundId}/${path}`, body);
      expect([r.status, r.body.code]).toEqual([409, 'round_closed']);
    }
    const out = await s.call(`/rounds/${roundId}/submit`, answer);
    expect(out.status).toBe(200);
    expect(out.body.score.time).toBe(0);
  });
  it('does not charge time spent waiting on the model', async () => {
    const clock = new Clock();
    const slow = { beta: { messages: { create: async () => { clock.tick(7000); throw new Error('down'); } } } };
    s = await serve({ clock, ai: new Ai({ client: slow as never, now: clock.now }) });
    const { roundId } = await s.open();
    expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-phone' })).body).toMatchObject({ remainingMs: 60_000, clue: { composedBy: 'rules' } });
    clock.tick(1000);
    expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-phone' })).body.remainingMs).toBe(59_000);
  });
  it('close stops the clock, and closing twice changes nothing', async () => {
    s = await serve();
    const { roundId } = await s.open();
    s.clock.tick(5000);
    expect((await s.call(`/rounds/${roundId}/close`, {})).body.remainingMs).toBe(55_000);
    s.clock.tick(5000);
    expect((await s.call(`/rounds/${roundId}/close`, {})).body.remainingMs).toBe(55_000);
    expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-money' })).body.code).toBe('round_closed');
  });
  it('a penalty never takes the clock below zero', async () => {
    s = await serve();
    const { roundId } = await s.open();
    s.clock.tick(56_000);
    expect((await s.call(`/rounds/${roundId}/hint`, {})).body).toMatchObject({ status: 'riddle', remainingMs: 0 });
    expect((await s.call(`/rounds/${roundId}/hint`, {})).status).toBe(409);
  });
  it('forgets rounds after 30 idle minutes', async () => {
    s = await serve();
    const { roundId } = await s.open();
    s.clock.tick(31 * 60_000);
    expect(await s.call(`/rounds/${roundId}/submit`, answer)).toMatchObject({ status: 404, body: { code: 'round_expired' } });
  });
});

describe('hints', () => {
  it('uses two records of the era, then declines for free when they run out', async () => {
    s = await serve();
    const { roundId } = await s.open('case-real'); // five usable records: two riddles, one left over
    const texts: string[] = [];
    for (let i = 0; i < 2; i++) {
      const h = (await s.call(`/rounds/${roundId}/hint`, {})).body;
      expect(h).toMatchObject({ status: 'riddle', composedBy: 'rules' });
      expect(h.text.match(/the mid \w+ thing/g)).toHaveLength(2);
      expect(h.text).not.toMatch(/film|\d{4}/);
      texts.push(h.text);
    }
    expect(texts[0]).not.toBe(texts[1]);
    expect((await s.call(`/rounds/${roundId}/hint`, {})).body).toMatchObject({ status: 'declined', remainingMs: 40_000 });
  });
});

describe('submitting', () => {
  it('saves one node however many submits arrive, together or later', async () => {
    s = await serve();
    const { roundId } = await s.open('case-fiction');
    const { clue } = (await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-music' })).body;
    const many = await Promise.all(Array.from({ length: 6 }, (_, i) => s.call(`/rounds/${roundId}/submit`, { ...answer, eraGuess: 1980 + i })));
    const later = await s.call(`/rounds/${roundId}/submit`, { ...answer, verdict: 'real' });
    for (const r of [...many, later]) expect(r.body).toEqual(many[0]!.body);
    const mine = (await s.call('/nodes')).body.nodes.filter((n: { isDemo: boolean }) => !n.isDemo);
    expect(mine).toHaveLength(1);
    const { body } = many[0]!;
    expect(body).toMatchObject({ originYear: 1983, node: { belief: 0.8, fictionScore: 1, mode: 'officer', questionsAsked: 1, category: 'culture' }, central: { kind: 'rumour', actualVersion: expect.any(String) } });
    expect(body.brier).toBeCloseTo(0.04);
    expect(body.clues).toEqual([{ clue, items: [expect.objectContaining({ entryId: 'rum-song', actualVersion: expect.any(String), sources: [expect.anything()] })] }]);
  });
  it('lets the player retry after a failed save, still with one node', async () => {
    const repo = await openLocalRepo(seed, await tempDir());
    const real = repo.addNode;
    let fail = true;
    repo.addNode = async (n) => { await real(n); if (fail) { fail = false; throw new Error('disk'); } };
    s = await serve({ repo });
    const { roundId } = await s.open();
    expect((await s.call(`/rounds/${roundId}/submit`, answer))).toMatchObject({ status: 500, body: { code: 'server' } });
    expect((await s.call(`/rounds/${roundId}/submit`, answer)).status).toBe(200);
    expect((await repo.recentNodes(500)).total).toBe(5);
  });
  it('gives the Examiner\'s verdict only afterwards, and the same one each time', async () => {
    s = await serve();
    const { roundId } = await s.open();
    expect((await s.call(`/rounds/${roundId}/verdict`)).status).toBe(409);
    await s.call(`/rounds/${roundId}/submit`, answer);
    const v = (await s.call(`/rounds/${roundId}/verdict`)).body;
    expect(v.composedBy).toBe('rules');
    expect((await s.call(`/rounds/${roundId}/verdict`)).body).toEqual(v);
  });
  it('keeps nodes across a restart', async () => {
    s = await serve();
    const { roundId } = await s.open();
    const { body } = await s.call(`/rounds/${roundId}/submit`, answer);
    const again = await openLocalRepo(seed, s.dir, s.clock.now);
    expect(await again.node(body.node.id)).toMatchObject({ id: body.node.id, isDemo: false });
  });
});

describe('secrets before submit', () => {
  it.each(['case-fiction', 'case-real'])('%s: no response gives anything away', async (caseId) => {
    s = await serve();
    const seen: unknown[] = [];
    const keep = async (path: string, body?: unknown) => { const r = await s.call(path, body); seen.push(r.body); return r.body; };
    const { papersStart: _a, papersEnd: _b, caseNo: _c, ...opened } = await s.open(caseId, 5);
    seen.push(opened);
    const r = `/rounds/${opened.roundId}`;
    const bank = await keep('/questions');
    for (const q of bank) {
      const a = await keep(`${r}/ask`, { questionId: q.id });
      if (a.clue) await keep(`${r}/crosscheck`, { clueId: a.clue.id });
    }
    await keep(`${r}/ask`, { text: 'music' });
    await keep(`${r}/ask`, { text: 'zzz qqq' });
    for (let i = 0; i < 4; i++) await keep(`${r}/hint`, {});
    await keep(`${r}/close`, {});
    await keep(`${r}/verdict`);
    const text = JSON.stringify(seen);
    expect(text).not.toMatch(/originYear|fictionScore|refIds|entryId|centralClaim|actualVersion|eraStart|eraEnd|"kind"|"sources"/);
    expect(text).not.toMatch(/\brec-|\brum-|case-fiction|case-real/);
    expect(text).not.toMatch(/\b(19|20)\d\d\b/);
    expect(text).not.toMatch(/rumour|fiction|Mandela/i);
  });
  it('holds for every real case, whichever question is asked', async () => {
    s = await serve({ data: seedData, limits: { all: 1e6, rounds: 1e6, ai: 1e6 } });
    const bank = (await s.call('/questions')).body;
    const dealt = new Set<string>();
    for (let i = 0; i < 400 && dealt.size < s.repo.catalog.cases.length; i++) {
      const { papersStart: _a, papersEnd: _b, caseNo: _c, durationMs: _d, ...opened } = (await s.call('/rounds', { minutes: 5, extendedTime: false })).body;
      if (dealt.has(opened.claimText)) continue;
      dealt.add(opened.claimText);
      const r = `/rounds/${opened.roundId}`;
      await s.call(`${r}/start`, {});
      const seen: unknown[] = [opened];
      for (const q of bank) {
        const { remainingMs: _r, ...a } = (await s.call(`${r}/ask`, { questionId: q.id })).body;
        seen.push(a);
      }
      const { remainingMs: _r, ...h } = (await s.call(`${r}/hint`, {})).body;
      seen.push(h);
      const text = JSON.stringify(seen);
      expect(text, opened.claimText).not.toMatch(/\b(19|20)\d\d\b/);
      expect(text, opened.claimText).not.toMatch(/originYear|fictionScore|refIds|entryId|actualVersion|eraStart|"kind"/);
      for (const e of s.repo.catalog.library) expect(text.includes(`"${e.id}"`), e.id).toBe(false);
    }
    expect(dealt.size).toBe(s.repo.catalog.cases.length);
  }, 60_000);
  it('gives clues ids that carry no meaning', async () => {
    s = await serve();
    const { roundId } = await s.open();
    const { clue } = (await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-money' })).body;
    expect(clue.id).toMatch(/^c_[0-9a-f]{32}$/);
  });
});

it('uses Claude\'s reconstruction when it is grounded', async () => {
  const { client } = fakeClaude({ json: { canAnswer: true, text: 'The telephone lived in the hall and we dressed for it.', usedIds: ['rec-phone-mid'] } });
  s = await serve({ ai: new Ai({ client }) });
  const { roundId } = await s.open();
  expect((await s.call(`/rounds/${roundId}/ask`, { questionId: 'q-phone' })).body.clue).toMatchObject({ stamp: 'reconstructed', composedBy: 'claude' });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/screens/officer/game.ts';

vi.stubGlobal('document', { documentElement: { dataset: {} } });
const { game, peek } = await import('../src/screens/officer/game.ts');

const round = (id: string) => ({ roundId: id, caseNo: 'BTI/2035/0001', persona: { id: 'p', name: 'A B', role: 'r', speculative: false }, note: 'n',
  questions: Array.from({ length: 10 }, (_, i) => ({ id: `q${i}`, text: `Question ${i}`, category: 'culture' })) });
type Reply = { status?: number; body: unknown } | Promise<{ status?: number; body: unknown }>;
let asked: string[], rounds: number, onAsk: (q: string) => Reply, onGuess: () => Reply;
const answer = (q: string) => ({ body: { asked: asked.length, answer: { questionId: q, questionText: q, category: 'culture', text: `said ${q}`, stamp: 'testimony' } } });

beforeEach(async () => {
  asked = []; rounds = 0; onAsk = answer;
  onGuess = () => ({ body: { roundId: 'r1', originYear: 1984, guess: 1985, errorYears: 1, asked: 1, score: { year: 800, thrift: 200, total: 1000 }, answers: [] } });
  vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
    let r: Reply;
    if (url.endsWith('/ask')) { const q = JSON.parse(init.body).questionId; asked.push(q); r = onAsk(q); }
    else r = url.endsWith('/guess') ? onGuess() : { body: round(`r${++rounds}`) };
    const { status = 200, body } = await r;
    return { ok: status < 400, json: async () => body };
  });
  await game.next();
});
const now = (): Game => peek();

describe('an officer round in the browser', () => {
  it('replays an asked question without going back to the server', async () => {
    await game.ask('q1'); await game.ask('q2'); await game.ask('q1');
    expect(asked).toEqual(['q1', 'q2']);
    expect(now()).toMatchObject({ shown: 'q1', waiting: null });
    expect(now().answers.map((a) => a.questionId)).toEqual(['q1', 'q2']);
  });
  it('stops at eight, but still replays', async () => {
    for (let i = 0; i < 10; i++) await game.ask(`q${i}`);
    expect(asked).toHaveLength(8);
    await game.ask('q0');
    expect(now()).toMatchObject({ shown: 'q0', phase: 'asking' });
  });
  it('takes one question at a time', async () => {
    const first = game.ask('q1'); await game.ask('q2'); await first;
    expect(asked).toEqual(['q1']);
  });
  it('needs one answer before a year, and lets the officer go back for more', async () => {
    game.date(true); expect(now().phase).toBe('asking');
    await game.ask('q1'); game.date(true); expect(now().phase).toBe('dating');
    game.date(false); await game.ask('q2'); expect(now().answers).toHaveLength(2);
  });
  it('keeps the round when an answer fails, and offers a new one only when it has expired', async () => {
    onAsk = () => ({ status: 500, body: { error: 'Jammed.', code: 'server' } });
    await game.ask('q1');
    expect(now()).toMatchObject({ error: 'Jammed.', lost: false, answers: [], waiting: null });
    onAsk = answer; await game.ask('q1'); expect(now()).toMatchObject({ error: null, shown: 'q1' });
    onAsk = () => ({ status: 410, body: { error: 'Gone.', code: 'round_expired' } });
    await game.ask('q2'); expect(now().lost).toBe(true);
    await game.ask('q1'); game.date(true); // nothing talks its way past that
    expect(now()).toMatchObject({ lost: true, error: 'Gone.', phase: 'asking' });
  });
  it('drops a late answer to a round that was left behind', async () => {
    let land!: (r: { body: unknown }) => void;
    onAsk = () => new Promise((done) => { land = done; });
    const late = game.ask('q1'); await Promise.resolve();
    await game.next(); land(answer('q1')); await late;
    expect(now()).toMatchObject({ answers: [], waiting: null, round: { roundId: 'r2' } });
  });
  it('closes on the guess', async () => {
    await game.ask('q1'); game.date(true); await game.guess();
    expect(now()).toMatchObject({ phase: 'dating', year: null }); // no year picked yet, so nothing to hand in
    game.setYear(1985); await game.guess();
    expect(now()).toMatchObject({ phase: 'closed', result: { errorYears: 1 } });
  });
});

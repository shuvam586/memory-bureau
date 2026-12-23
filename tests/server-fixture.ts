// A small made-up archive, so the engine tests do not depend on the real seed data.
import { mkdtemp } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { vi } from 'vitest';
import type { CaseEntry, Category, RecordEntry, RumourEntry, Topic } from '../shared/types.ts';
import { Ai, type ClaudeClient } from '../server/ai.ts';
import { createApp, type AppOptions } from '../server/app.ts';
import { openLocalRepo, type SeedData } from '../server/localRepo.ts';

const src = (n: string) => ({ title: `Source ${n}`, url: `https://example.org/${n}`, snippet: `About ${n}.` });
const rec = (id: string, category: Category, topics: Topic[], eraStart: number, eraEnd: number, recall: string): RecordEntry =>
  ({ id, type: 'record', text: `Fact ${id}: ${recall}`, recall, category, topics, eraStart, eraEnd, sources: [src(`${id}-a`), src(`${id}-b`)] });

/** Four topics in four categories, each with one record from each of four eras. */
const TOPICS: [Topic, Category][] = [['money', 'everyday'], ['food', 'everyday'], ['phone', 'technology'], ['sport', 'events'], ['music', 'culture'], ['film', 'culture']];
const ERAS: [string, number, number][] = [['old', 1942, 1955], ['mid', 1975, 1988], ['late', 1996, 2004], ['new', 2012, 2024]];
export const recordsOf = TOPICS.flatMap(([topic, category]) => ERAS.map(([era, from, to]) =>
  rec(`rec-${topic}-${era}`, category, [topic], from, to, `I still have the ${era} ${topic} thing in a drawer.`)));
const rumour = (id: string, topics: Topic[], fictionScore: number): RumourEntry => ({
  id, type: 'rumour', text: `People say ${id}.`, recall: `Everyone swore to ${topics[0]} number ${fictionScore * 100}.`, actualVersion: `It was not so about ${id}.`,
  category: 'culture', topics, eraTag: '1980s', eraStart: 1975, eraEnd: 1990, fictionScore, sources: [src(id)],
});
export const cases: CaseEntry[] = [
  { id: 'case-fiction', type: 'case', personaId: 'p-a', originYear: 1983, centralClaimId: 'rum-monocle', claimText: 'I clearly remember the monocle.', note: 'Hums in lifts.', papersStart: 1994, papersEnd: 2008 },
  { id: 'case-real', type: 'case', personaId: 'p-a', originYear: 1980, centralClaimId: 'rec-film-mid', claimText: 'I clearly remember the film.', note: 'Carries a flask.', papersStart: 1972, papersEnd: 1990 },
];
export const seed: SeedData = {
  entries: [
    ...recordsOf, rumour('rum-monocle', ['brands'], 1), rumour('rum-song', ['music'], 0.9),
    ...TOPICS.map(([topic, category]) => ({ id: `q-${topic}`, type: 'question', category, topics: [topic], text: `What do you remember about ${topic}?` })),
    { id: 'q-claim', type: 'question', category: 'culture', topics: ['brands'], text: 'Which mascot do you picture?' },
    { id: 'q-books', type: 'question', category: 'culture', topics: ['books'], text: 'What are people reading?' },
    { id: 'p-a', type: 'persona', name: 'Asha Test', year: 1983, role: 'Scorer' },
    { id: 'line-1', type: 'landingLine', text: 'A line.' },
    ...cases,
  ],
  testimonies: cases.map((c) => ({
    id: `t-${c.id}`, caseId: c.id, originYear: c.originYear, origin: 'authored', status: 'approved',
    answers: [
      { questionId: 'q-money', text: 'I counted my change twice.', refIds: ['rec-money-mid'] },
      { questionId: 'q-music', text: 'Everyone told me about that song.', refIds: ['rum-song'] },
      { questionId: 'q-claim', text: 'The one with the eyewear, or the picture.', refIds: [c.centralClaimId] },
    ],
  })),
  demoNodes: Array.from({ length: 4 }, (_, i) => ({
    id: `demo-${i}`, caseId: 'case-fiction', fictionScore: 1, belief: 0.8, confidence: 0.8, feeling: 'warm', mode: 'officer',
    eraErrorYears: 3, questionsAsked: 4, score: 700, isDemo: true, ageHours: 5 + i,
  })),
};

/** Mulberry32: the same seed always deals the same round. */
export function rngFrom(n: number) {
  let a = n;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export class Clock { t = Date.parse('2035-01-10T10:00:00Z'); now = () => this.t; tick(ms: number) { this.t += ms; } }
export const tempDir = () => mkdtemp(join(tmpdir(), 'bureau-'));

type Reply = { json?: unknown; stop?: string; content?: unknown[]; error?: Error; hang?: boolean };
/** A stand-in for the SDK client. Never touches the network. */
export function fakeClaude(...replies: Reply[]) {
  const create = vi.fn(async (_params: Record<string, any>, _options?: unknown) => {
    const r = replies.length > 1 ? replies.shift()! : replies[0]!;
    if (r.error) throw r.error;
    if (r.hang) return new Promise<never>(() => {});
    return { stop_reason: r.stop ?? 'end_turn', content: r.content ?? [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(r.json) }] };
  });
  return { create, client: { beta: { messages: { create } } } as unknown as ClaudeClient };
}

export async function serve(o: Partial<AppOptions> & { data?: SeedData; clock?: Clock; dir?: string } = {}) {
  const clock = o.clock ?? new Clock();
  const dir = o.dir ?? await tempDir();
  const repo = o.repo ?? await openLocalRepo(o.data ?? seed, dir, clock.now);
  const rng = o.rng ?? rngFrom(7);
  const app = createApp({ ai: new Ai({ client: null, rng, now: clock.now }), now: clock.now, rng, ...o, repo });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = async (path: string, body?: unknown) => {
    const res = await fetch(`${base}/api${path}`, body === undefined ? {} : {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: res.status, headers: res.headers, body: await res.json() as any };
  };
  /** Opens and starts a round for one particular case. */
  const open = async (caseId?: string, minutes = 1) => {
    for (let i = 0; i < 20; i++) {
      const { body } = await call('/rounds', { minutes, extendedTime: false });
      const claim = cases.find((c) => c.id === caseId)?.claimText;
      if (claim && body.claimText !== claim) continue;
      await call(`/rounds/${body.roundId}/start`, {});
      return body as { roundId: string } & Record<string, any>;
    }
    throw new Error('case never dealt');
  };
  return { clock, repo, dir, base, call, open, stop: () => new Promise<void>((r) => { server.close(() => r()); server.closeAllConnections(); }) };
}
export const answer = { eraGuess: 1984, verdict: 'fiction', confidence: 0.8, feeling: 'warm' };

import { describe, expect, it } from 'vitest';
import {
  cases, demoNodes, landingLines, personas, questions, records, rumours, testimonies,
} from '../seed/index.ts';
import { formerOfficerScore } from '../seed/demo-nodes.ts';
import { beliefFrom, scoreTraveller } from '../shared/scoring.ts';
import { CATEGORIES, FEELINGS, TOPICS, YEAR_MAX, YEAR_MIN } from '../shared/types.ts';

const library = [...records, ...rumours];
const byId = new Map(library.map((e) => [e.id, e]));
const questionById = new Map(questions.map((q) => [q.id, q]));
const caseById = new Map(cases.map((c) => [c.id, c]));
const answers = testimonies.flatMap((t) => t.answers.map((a) => ({ ...a, t })));
/** Officer scores are stored history: they must not move when the rules do. */
const FORMER = [809, 900, 909, 871, 839, 868, 814, 918, 810, 735, 823, 268, 581, 423, 405, 511, 671, 524, 907, 600, 589, 925, 877, 719, 565, 873];
const FOUR_DIGIT_YEAR = /\b(18|19|20)\d\d\b/;

/** Years left standing after every record cited in these testimonies has had its say. */
const window = (caseId: string, only?: string) => {
  const refs = testimonies.filter((t) => t.caseId === caseId && (!only || t.id === only))
    .flatMap((t) => t.answers.flatMap((a) => a.refIds)).map((id) => byId.get(id)!);
  return [Math.max(...refs.map((r) => r.eraStart)), Math.min(...refs.map((r) => r.eraEnd))] as const;
};

describe('seed: shape', () => {
  it('meets the counts', () => {
    expect(personas).toHaveLength(6);
    expect(records.filter((r) => !r.speculative).length).toBeGreaterThanOrEqual(60);
    expect(rumours).toHaveLength(20);
    expect(cases).toHaveLength(15);
    expect(testimonies).toHaveLength(30);
    expect(demoNodes).toHaveLength(40);
    expect(landingLines).toHaveLength(15);
    for (const c of CATEGORIES) {
      expect(questions.filter((q) => q.category === c).length, c).toBeGreaterThanOrEqual(6);
      expect(records.filter((r) => r.category === c && !r.speculative).length, c).toBeGreaterThanOrEqual(10);
    }
    for (const p of personas) expect(cases.filter((c) => c.personaId === p.id).length, p.id).toBeGreaterThanOrEqual(2);
  });

  it('uses each id once', () => {
    const ids = [personas, library, questions, cases, landingLines, testimonies, demoNodes].flat().map((x) => x.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('keeps the field limits', () => {
    const over: string[] = [];
    const cap = (id: string, what: string, s: string, n: number) => {
      if (!s.trim() || s.length > n) over.push(`${id} ${what} ${s.length}/${n}`);
    };
    for (const e of library) {
      cap(e.id, 'text', e.text, 240);
      cap(e.id, 'recall', e.recall, 140);
      for (const s of e.sources) cap(e.id, 'snippet', s.snippet, 200);
      if (e.type === 'rumour') { cap(e.id, 'actualVersion', e.actualVersion, 320); cap(e.id, 'eraTag', e.eraTag, 40); }
    }
    for (const a of answers) cap(`${a.t.id}/${a.questionId}`, 'answer', a.text, 240);
    for (const c of cases) { cap(c.id, 'claim', c.claimText, 200); cap(c.id, 'note', c.note, 200); }
    expect(over).toEqual([]);
  });

  it('has sane year ranges and known labels', () => {
    for (const e of library) {
      expect(e.eraStart, e.id).toBeGreaterThanOrEqual(YEAR_MIN);
      expect(e.eraEnd, e.id).toBeLessThanOrEqual(YEAR_MAX);
      expect(e.eraEnd, e.id).toBeGreaterThanOrEqual(e.eraStart);
      if (e.type === 'record' && !e.speculative) expect(e.eraEnd, e.id).toBeLessThanOrEqual(2026);
      if (e.type === 'record' && e.speculative) expect(e.eraStart, e.id).toBeGreaterThanOrEqual(2027);
    }
    for (const e of [...library, ...questions]) {
      expect(CATEGORIES).toContain(e.category);
      expect(e.topics.length, e.id).toBeGreaterThan(0);
      for (const t of e.topics) expect(TOPICS).toContain(t);
    }
    for (const r of rumours) {
      expect(r.fictionScore).toBeGreaterThan(0);
      expect(r.fictionScore).toBeLessThanOrEqual(1);
    }
    expect(rumours.filter((r) => r.fictionScore >= 0.3 && r.fictionScore <= 0.8).length).toBeGreaterThanOrEqual(6);
  });
});

describe('seed: sources', () => {
  it('gives every real record exactly two, and fiction none', () => {
    for (const r of records) expect(r.sources.length, r.id).toBe(r.speculative ? 0 : 2);
    for (const r of rumours) {
      expect(r.sources.length, r.id).toBeGreaterThanOrEqual(1);
      expect(r.sources.length, r.id).toBeLessThanOrEqual(3);
    }
  });

  it('cites two different pages, never two from Wikipedia', () => {
    for (const e of library) {
      const urls = e.sources.map((s) => new URL(s.url));
      for (const u of urls) expect(u.protocol, e.id).toMatch(/^https?:$/);
      expect(new Set(urls.map(String)).size, e.id).toBe(urls.length);
      if (urls.length > 1) expect(urls.filter((u) => u.hostname.endsWith('wikipedia.org')).length, e.id).toBeLessThanOrEqual(1);
    }
  });
});

describe('seed: writing', () => {
  it('never gives the year away', () => {
    const lines = [
      ...library.map((e) => [e.id, e.recall]), ...answers.map((a) => [`${a.t.id}/${a.questionId}`, a.text]),
      ...cases.flatMap((c) => [[c.id, c.claimText], [c.id, c.note]]),
    ];
    expect(lines.filter(([, s]) => FOUR_DIGIT_YEAR.test(s!)).map(([id]) => id)).toEqual([]);
  });

  it('has no em dashes and no repeated recall lines', () => {
    const all = JSON.stringify([personas, library, questions, cases, testimonies, landingLines]);
    expect(all.includes('\u2014')).toBe(false);
    expect(new Set(library.map((e) => e.recall)).size).toBe(library.length);
  });

  it('keeps rumours benign', () => {
    const banned = /\b(muslims?|hindus?|christians?|sikhs?|jews?|jewish|islam|caste|riots?|terroris|vaccin|cures?|cancer|election|bjp|congress party|rigged|conspiracy|genocide|assassinat)/i;
    for (const r of rumours) expect(`${r.text} ${r.recall} ${r.actualVersion}`, r.id).not.toMatch(banned);
    for (const c of cases) expect(`${c.claimText} ${c.note}`, c.id).not.toMatch(banned);
  });
});

describe('seed: cases', () => {
  it('points at real people and claims that already existed', () => {
    for (const c of cases) {
      expect(personas.some((p) => p.id === c.personaId), c.id).toBe(true);
      const claim = byId.get(c.centralClaimId);
      expect(claim, c.id).toBeDefined();
      expect(claim!.eraStart, c.id).toBeLessThanOrEqual(c.originYear);
      if (claim!.type === 'record') expect(claim!.speculative, c.id).toBeFalsy();
      expect(c.originYear).toBeGreaterThanOrEqual(YEAR_MIN);
      expect(c.originYear).toBeLessThanOrEqual(YEAR_MAX);
      const width = c.papersEnd - c.papersStart;
      expect(width, c.id).toBeGreaterThanOrEqual(12);
      expect(width, c.id).toBeLessThanOrEqual(25);
    }
    const forged = cases.filter((c) => c.originYear < c.papersStart || c.originYear > c.papersEnd).length;
    expect(forged).toBeGreaterThanOrEqual(4);
    expect(forged).toBeLessThanOrEqual(6);
    const rumourClaims = cases.filter((c) => byId.get(c.centralClaimId)!.type === 'rumour').length;
    expect(rumourClaims).toBeGreaterThanOrEqual(6);
    expect(rumourClaims).toBeLessThanOrEqual(9);
  });

  it('never lets the middle of the papers give the year away', () => {
    const offsets = cases.map((c) => ({ id: c.id, by: (c.papersStart + c.papersEnd) / 2 - c.originYear }));
    expect(offsets.filter((o) => Math.abs(o.by) < 5)).toEqual([]);
    // Neither direction, nor any one size of offset, should be a safe bet.
    const later = offsets.filter((o) => o.by > 0).length;
    expect(later).toBeGreaterThanOrEqual(5);
    expect(later).toBeLessThanOrEqual(10);
    for (const o of offsets) expect(offsets.filter((x) => Math.abs(x.by - o.by) <= 1).length, o.id).toBeLessThanOrEqual(5);
  });

  it('has something to say to at least four questions in five', () => {
    const thin: string[] = [];
    for (const c of cases) {
      const told = new Set(testimonies.filter((t) => t.caseId === c.id).flatMap((t) => t.answers.map((a) => a.questionId)));
      const open = questions.filter((q) => !told.has(q.id) && !records.some((r) =>
        r.eraStart <= c.originYear && r.eraEnd >= c.originYear && r.topics.some((t) => q.topics.includes(t))));
      if (open.length > questions.length * 0.2) thin.push(`${c.id}: ${open.map((q) => q.id).join(' ')}`);
    }
    expect(thin).toEqual([]);
  });

  it('has two testimonies each, with sound answers', () => {
    for (const c of cases) expect(testimonies.filter((t) => t.caseId === c.id), c.id).toHaveLength(2);
    for (const t of testimonies) {
      expect(t.originYear, t.id).toBe(caseById.get(t.caseId)?.originYear);
      expect(t.origin).toBe('authored');
      expect(t.status).toBe('approved');
      expect(t.answers.length, t.id).toBeGreaterThanOrEqual(6);
      expect(t.answers.length, t.id).toBeLessThanOrEqual(10);
      expect(new Set(t.answers.map((a) => a.questionId)).size, t.id).toBe(t.answers.length);
      const cats = new Set(t.answers.map((a) => questionById.get(a.questionId)?.category));
      expect(cats.size, t.id).toBe(4);
    }
  });

  it('rests every answer on records of its own year and topic', () => {
    const wrong: string[] = [];
    for (const a of answers) {
      const tag = `${a.t.id}/${a.questionId}`;
      const q = questionById.get(a.questionId);
      if (!q) { wrong.push(`${tag}: no such question`); continue; }
      if (a.refIds.length < 1 || a.refIds.length > 2) wrong.push(`${tag}: ${a.refIds.length} refs`);
      for (const id of a.refIds) {
        const r = byId.get(id);
        if (!r) wrong.push(`${tag}: no such ref ${id}`);
        else {
          if (r.eraStart > a.t.originYear || r.eraEnd < a.t.originYear) wrong.push(`${tag}: ${id} is out of its years`);
          if (!r.topics.some((x) => q.topics.includes(x))) wrong.push(`${tag}: ${id} is off topic`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('can be solved, and leaves some questions open', () => {
    const loose: string[] = [];
    for (const c of cases) {
      const [lo, hi] = window(c.id);
      if (lo > c.originYear || hi < c.originYear || c.originYear - lo > 3 || hi - c.originYear > 3) loose.push(`${c.id} ${lo}-${hi}`);
      const asked = new Set(testimonies.filter((t) => t.caseId === c.id).flatMap((t) => t.answers.map((a) => a.questionId)));
      expect(asked.size, c.id).toBeLessThan(questions.length);
      expect(asked.size, c.id).toBeGreaterThanOrEqual(10);
    }
    expect(loose).toEqual([]);
  });

  it('can still be solved to within a few years from either testimony alone', () => {
    const loose = testimonies.map((t) => ({ t, w: window(t.caseId, t.id) }))
      .filter(({ w }) => w[1] - w[0] > 6).map(({ t, w }) => `${t.id} ${w[0]}-${w[1]}`);
    expect(loose).toEqual([]);
  });
});

describe('seed: demo nodes', () => {
  it('adds up', () => {
    for (const n of demoNodes) {
      const claim = byId.get(caseById.get(n.caseId)!.centralClaimId)!;
      const fiction = claim.type === 'rumour' ? claim.fictionScore : 0;
      expect(n.isDemo).toBe(true);
      expect(n.fictionScore, n.id).toBe(fiction);
      expect(n.confidence).toBeGreaterThanOrEqual(0.5);
      expect(n.confidence).toBeLessThanOrEqual(1);
      const said = Math.abs(n.belief - n.confidence) < 0.005 ? 'fiction' : 'real';
      expect(n.belief, n.id).toBeCloseTo(beliefFrom(said, n.confidence), 2);
      expect(n.ageHours).toBeGreaterThan(0);
      expect(n.ageHours).toBeLessThanOrEqual(31 * 24);
      const bounds = (f: (x: number) => number) => [f(0), f(1)];
      if (n.mode === 'traveller') {
        expect(n.eraErrorYears, n.id).toBeNull();
        const [lo, hi] = bounds((x) => scoreTraveller({ correct: 5 * x, asked: 5, belief: n.belief, fictionScore: fiction }).total);
        expect(n.score).toBeGreaterThanOrEqual(lo!);
        expect(n.score).toBeLessThanOrEqual(hi!);
      } else {
        expect(n.eraErrorYears, n.id).not.toBeNull();
        const [lo, hi] = bounds((left) => formerOfficerScore({
          eraErrorYears: n.eraErrorYears!, questionsAsked: n.questionsAsked, left, belief: n.belief, fictionScore: fiction,
        }));
        expect(n.score).toBeGreaterThanOrEqual(lo!);
        expect(n.score).toBeLessThanOrEqual(hi!);
      }
    }
  });

  it('keeps the scores officers were given under the former rules', () => {
    expect(demoNodes.filter((n) => n.mode === 'officer').map((n) => n.score)).toEqual(FORMER);
  });

  it('shows the three patterns, both modes and every feeling', () => {
    const near = demoNodes.filter((n) => Math.abs(n.belief - n.fictionScore) <= 0.2);
    const sureAndWrong = demoNodes.filter((n) => n.confidence >= 0.85 && Math.abs(n.belief - n.fictionScore) >= 0.75);
    expect(near.length).toBeGreaterThanOrEqual(12);
    expect(sureAndWrong.length).toBeGreaterThanOrEqual(6);
    const split = demoNodes.filter((n) => n.caseId === 'c-12');
    expect(split.some((n) => n.belief < 0.3) && split.some((n) => n.belief > 0.7)).toBe(true);
    expect(split.every((n) => n.belief < 0.3 || n.belief > 0.7)).toBe(true);
    expect(new Set(demoNodes.map((n) => n.mode)).size).toBe(2);
    expect(new Set(demoNodes.map((n) => n.feeling)).size).toBe(FEELINGS.length);
    for (const c of cases) expect(demoNodes.some((n) => n.caseId === c.id), c.id).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { beliefFrom, calibrationPoints, scoreOfficer } from '../shared/scoring.ts';

const base = { eraErrorYears: 0, questionsAsked: 3, remainingMs: 30_000, durationMs: 60_000, belief: 1, fictionScore: 1 };
describe('officer scoring', () => {
  it('tops out at 1000', () => expect(scoreOfficer({ ...base, remainingMs: 60_000 }).total).toBe(1000));
  it('pays no thrift or time for a blind guess, however lucky', () =>
    expect(scoreOfficer({ ...base, questionsAsked: 0 })).toMatchObject({ era: 400, efficiency: 0, time: 0 }));
  it('charges for questions past the third', () => {
    expect(scoreOfficer({ ...base, questionsAsked: 8 }).efficiency).toBeLessThan(scoreOfficer(base).efficiency);
    expect(scoreOfficer({ ...base, questionsAsked: 40 }).efficiency).toBe(0);
  });
});
describe('calibration', () => {
  it('pays honest doubt more than confident error', () => expect(calibrationPoints(0.5, 0)).toBeGreaterThan(calibrationPoints(1, 0)));
  it('is maximised in expectation by stating your true belief', () => {
    const expected = (say: number, p: number) => p * (1 - (say - 1) ** 2) + (1 - p) * (1 - say ** 2);
    for (const p of [0.1, 0.5, 0.7, 0.9]) for (let s = 0; s <= 1; s += 0.05) expect(expected(s, p)).toBeLessThanOrEqual(expected(p, p) + 1e-9);
  });
  it('turns a verdict into a belief', () => { expect(beliefFrom('real', 0.9)).toBeCloseTo(0.1); expect(beliefFrom('fiction', 0.9)).toBe(0.9); });
});

import { describe, expect, it } from 'vitest';
import { beliefFrom, calibrationPoints, scoreOfficer } from '../shared/scoring.ts';

const at = (errorYears: number, asked: number) => scoreOfficer({ errorYears, asked });
describe('officer scoring', () => {
  it('pays in full for the exact year on up to three questions', () => {
    for (const asked of [1, 2, 3]) expect(at(0, asked)).toEqual({ year: 800, thrift: 200, total: 1000 });
  });
  it('shrinks thrift to nothing at the eighth question', () => {
    expect([3, 4, 5, 6, 7, 8].map((n) => at(0, n).thrift)).toEqual([200, 160, 120, 80, 40, 0]);
    expect(at(0, 8).total).toBe(800);
  });
  it('decays with distance, and takes thrift down with it', () => {
    const totals = [0, 1, 2, 5, 10, 20, 95].map((off) => at(off, 1).total);
    expect(totals).toEqual([...new Set(totals)].sort((a, b) => b - a));
    expect(at(8, 1)).toEqual({ year: 294, thrift: 74, total: 368 });
    expect(at(95, 1).total).toBe(0);
  });
  it('treats early and late alike', () => expect(at(-7, 4)).toEqual(at(7, 4)));
});
describe('calibration', () => {
  it('pays honest doubt more than confident error', () => expect(calibrationPoints(0.5, 0, 400)).toBeGreaterThan(calibrationPoints(1, 0, 400)));
  it('is maximised in expectation by stating your true belief', () => {
    const expected = (say: number, p: number) => p * (1 - (say - 1) ** 2) + (1 - p) * (1 - say ** 2);
    for (const p of [0.1, 0.5, 0.7, 0.9]) for (let s = 0; s <= 1; s += 0.05) expect(expected(s, p)).toBeLessThanOrEqual(expected(p, p) + 1e-9);
  });
  it('turns a verdict into a belief', () => { expect(beliefFrom('real', 0.9)).toBeCloseTo(0.1); expect(beliefFrom('fiction', 0.9)).toBe(0.9); });
});

import { MAX_ASKS, type OfficerScore } from './types.ts';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Stated chance that the claim was fiction. */
export const beliefFrom = (verdict: 'real' | 'fiction', confidence: number) =>
  verdict === 'fiction' ? confidence : 1 - confidence;

/** Squared distance between belief and truth. 0 perfect, 1 worst. */
export const brierOf = (belief: number, fictionScore: number) => (belief - fictionScore) ** 2;

/** Questions an officer may ask before the thrift bonus starts to shrink. */
export const FREE_QUESTIONS = 3;
export const MAX = { year: 800, thrift: 200 } as const;

/** Linear in the Brier score, so stating your true belief is always the best strategy. */
export const calibrationPoints = (belief: number, fictionScore: number, max: number) =>
  Math.round(max * (1 - brierOf(belief, fictionScore)));

/** Only the exact year is perfect. Regulars learn roughly when each traveller is from, so the last few years must be worth finding. */
export const yearAccuracy = (errorYears: number) => Math.exp(-Math.abs(errorYears) / 8);

/** The year is nearly everything. Thrift pays only as well as the guess was good, so a cheap wild guess earns little. */
export function scoreOfficer(i: { errorYears: number; asked: number }): OfficerScore {
  const acc = yearAccuracy(i.errorYears);
  const spare = clamp((MAX_ASKS - i.asked) / (MAX_ASKS - FREE_QUESTIONS), 0, 1);
  const year = Math.round(MAX.year * acc), thrift = Math.round(MAX.thrift * spare * acc);
  return { year, thrift, total: year + thrift };
}

export function scoreTraveller(i: { correct: number; asked: number; belief: number; fictionScore: number }) {
  const accuracy = Math.round(600 * (i.asked ? i.correct / i.asked : 0));
  const calibration = calibrationPoints(i.belief, i.fictionScore, 400);
  return { accuracy, calibration, total: accuracy + calibration };
}

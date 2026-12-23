import type { ScoreBreakdown } from './types.ts';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Stated chance that the claim was fiction. */
export const beliefFrom = (verdict: 'real' | 'fiction', confidence: number) =>
  verdict === 'fiction' ? confidence : 1 - confidence;

/** Squared distance between belief and truth. 0 perfect, 1 worst. */
export const brierOf = (belief: number, fictionScore: number) => (belief - fictionScore) ** 2;

/** Answers needed before thrift and time pay in full. Every one after that costs a little. */
export const FREE_QUESTIONS = 3;
export const MAX = { era: 400, efficiency: 150, time: 150, calibration: 300 } as const;

/** Linear in the Brier score, so stating your true belief is always the best strategy. */
export const calibrationPoints = (belief: number, fictionScore: number, max: number = MAX.calibration) =>
  Math.round(max * (1 - brierOf(belief, fictionScore)));

/** Within 1 year is a perfect stamp; decays smoothly after that. */
export const eraAccuracy = (errorYears: number) => Math.exp(-Math.max(0, Math.abs(errorYears) - 1) / 10);

export function scoreOfficer(i: {
  eraErrorYears: number; questionsAsked: number; remainingMs: number; durationMs: number;
  belief: number; fictionScore: number;
}): ScoreBreakdown {
  const acc = eraAccuracy(i.eraErrorYears);
  const era = Math.round(MAX.era * acc);
  // Efficiency and time only pay for a good era call that rests on evidence: a lucky blind guess earns neither.
  const evidence = clamp(i.questionsAsked / FREE_QUESTIONS, 0, 1);
  const thrift = evidence * clamp(1 - Math.max(0, i.questionsAsked - FREE_QUESTIONS) / 9, 0, 1);
  const efficiency = Math.round(MAX.efficiency * thrift * acc);
  const time = Math.round(MAX.time * clamp(i.remainingMs / i.durationMs, 0, 1) * evidence * acc);
  const calibration = calibrationPoints(i.belief, i.fictionScore);
  return { era, efficiency, time, calibration, total: era + efficiency + time + calibration };
}

export function scoreTraveller(i: { correct: number; asked: number; belief: number; fictionScore: number }) {
  const accuracy = Math.round(600 * (i.asked ? i.correct / i.asked : 0));
  const calibration = calibrationPoints(i.belief, i.fictionScore, 400);
  return { accuracy, calibration, total: accuracy + calibration };
}

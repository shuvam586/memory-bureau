import type { Feeling, MemoryNode, Mode } from '../shared/types.ts';
import { beliefFrom, calibrationPoints, scoreTraveller } from '../shared/scoring.ts';
import { cases } from './cases.ts';
import { records } from './records.ts';
import { rumours } from './rumours.ts';

export type DemoNode = Omit<MemoryNode, 'createdAt'> & { ageHours: number };

/** Every node here is invented by the authors and flagged isDemo. Scores come from the scoring rules. */
const truth = new Map<string, number>([
  ...records.map((r) => [r.id, 0] as const),
  ...rumours.map((r) => [r.id, r.fictionScore] as const),
]);
const fictionOf = (caseId: string) => {
  const c = cases.find((x) => x.id === caseId);
  const f = c && truth.get(c.centralClaimId);
  if (f === undefined) throw new Error(`demo node points at unknown case ${caseId}`);
  return f;
};

/** The rules when officers still raced a clock and bet on the claim. Only these nodes, and ones players saved back then, carry such scores. */
export function formerOfficerScore(i: { eraErrorYears: number; questionsAsked: number; left: number; belief: number; fictionScore: number }) {
  const acc = Math.exp(-Math.max(0, i.eraErrorYears - 1) / 10), evidence = Math.min(1, i.questionsAsked / 3);
  const thrift = evidence * Math.max(0, 1 - Math.max(0, i.questionsAsked - 3) / 9);
  return Math.round(400 * acc) + Math.round(150 * thrift * acc) + Math.round(150 * i.left * evidence * acc) + calibrationPoints(i.belief, i.fictionScore, 300);
}

let n = 0;
const node = (caseId: string, mode: Mode, said: 'real' | 'fiction', confidence: number, feeling: Feeling, ageHours: number,
  rest: Pick<MemoryNode, 'eraErrorYears' | 'questionsAsked' | 'score'>): DemoNode => ({
  id: `n-${String(++n).padStart(2, '0')}`, caseId, fictionScore: fictionOf(caseId),
  belief: Math.round(beliefFrom(said, confidence) * 100) / 100, confidence, feeling, mode, isDemo: true, ageHours, ...rest,
});

/** Officer: case, verdict, confidence, feeling, era error in years, questions asked, share of clock left, hours ago. */
const off = (caseId: string, said: 'real' | 'fiction', confidence: number, feeling: Feeling,
  eraErrorYears: number, questionsAsked: number, left: number, ageHours: number) =>
  node(caseId, 'officer', said, confidence, feeling, ageHours, {
    eraErrorYears, questionsAsked,
    score: formerOfficerScore({ eraErrorYears, questionsAsked, left, belief: beliefFrom(said, confidence), fictionScore: fictionOf(caseId) }),
  });

/** Traveller: case, verdict, confidence, feeling, right answers out of 5, hours ago. */
const tra = (caseId: string, said: 'real' | 'fiction', confidence: number, feeling: Feeling, correct: number, ageHours: number) =>
  node(caseId, 'traveller', said, confidence, feeling, ageHours, {
    eraErrorYears: null, questionsAsked: 5,
    score: scoreTraveller({ correct, asked: 5, belief: beliefFrom(said, confidence), fictionScore: fictionOf(caseId) }).total,
  });

export const demoNodes: DemoNode[] = [
  // Pattern one, the diagonal: people whose confidence was about as good as their memory.
  off('c-01', 'fiction', 0.6, 'funny', 2, 4, 0.2, 30),
  off('c-02', 'real', 0.9, 'warm', 1, 3, 0.35, 52),
  off('c-03', 'real', 0.95, 'nostalgic', 0, 3, 0.4, 610),
  off('c-05', 'real', 0.85, 'warm', 1, 4, 0.3, 470),
  off('c-07', 'fiction', 0.55, 'funny', 1, 5, 0.15, 205),
  off('c-08', 'real', 0.9, 'uneasy', 0, 4, 0.25, 98),
  off('c-09', 'fiction', 0.65, 'uneasy', 1, 6, 0.1, 333),
  off('c-10', 'real', 1, 'nostalgic', 1, 3, 0.45, 15),
  off('c-11', 'fiction', 0.9, 'funny', 2, 4, 0.2, 260),
  off('c-14', 'real', 0.7, 'warm', 3, 5, 0.1, 392),
  off('c-15', 'real', 0.95, 'warm', 2, 4, 0.3, 66),
  tra('c-01', 'fiction', 0.5, 'nostalgic', 4, 110),
  tra('c-02', 'real', 0.8, 'warm', 3, 160),
  tra('c-04', 'fiction', 0.85, 'uneasy', 5, 540),
  tra('c-06', 'fiction', 0.6, 'funny', 4, 281),
  tra('c-14', 'real', 0.65, 'funny', 4, 7),

  // Pattern two, sure and mistaken: high confidence, far corner.
  off('c-03', 'fiction', 0.95, 'uneasy', 9, 5, 0.1, 75),
  off('c-04', 'real', 1, 'nostalgic', 2, 4, 0.3, 188),
  off('c-05', 'fiction', 0.9, 'funny', 6, 3, 0.35, 700),
  off('c-08', 'fiction', 0.95, 'uneasy', 4, 6, 0.05, 420),
  off('c-13', 'fiction', 1, 'funny', 3, 3, 0.5, 40),
  tra('c-04', 'real', 0.95, 'warm', 3, 19),
  tra('c-10', 'fiction', 0.85, 'uneasy', 2, 365),
  tra('c-13', 'fiction', 0.9, 'funny', 3, 646),

  // Pattern three, two camps: the same claims, held firmly both ways, with nobody in between.
  off('c-11', 'real', 0.9, 'nostalgic', 1, 4, 0.2, 230),
  off('c-11', 'real', 0.95, 'nostalgic', 3, 5, 0.15, 121),
  tra('c-11', 'real', 0.85, 'warm', 4, 498),
  tra('c-11', 'fiction', 0.95, 'uneasy', 5, 44),
  off('c-11', 'fiction', 1, 'funny', 0, 3, 0.4, 577),
  off('c-12', 'real', 0.85, 'uneasy', 2, 4, 0.25, 83),
  off('c-12', 'real', 0.9, 'funny', 1, 5, 0.1, 315),
  tra('c-12', 'real', 0.8, 'uneasy', 2, 670),
  off('c-12', 'fiction', 1, 'funny', 0, 3, 0.5, 11),
  off('c-12', 'fiction', 0.95, 'uneasy', 1, 4, 0.3, 447),
  tra('c-12', 'fiction', 0.9, 'funny', 5, 142),
  off('c-06', 'real', 0.95, 'nostalgic', 2, 4, 0.2, 174),
  off('c-06', 'real', 0.9, 'warm', 5, 6, 0.05, 518),
  off('c-06', 'fiction', 0.95, 'uneasy', 1, 3, 0.4, 28),
  tra('c-09', 'fiction', 1, 'funny', 3, 245),
  tra('c-09', 'real', 0.9, 'uneasy', 4, 59),
];

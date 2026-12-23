// The Examiner without a model: two sentences, chosen by outcome, using the round's own numbers.
import type { Feeling } from '../shared/types.ts';

export interface ExaminerFacts {
  eraErrorYears: number; questionsAsked: number; confidencePercent: number; verdict: 'real' | 'fiction';
  fictionPercent: number; brier: number; score: number; feeling: Feeling;
}
export type EraOutcome = 'good' | 'near' | 'bad';
export type CalibrationOutcome = 'calibrated' | 'overconfident' | 'unsure' | 'middling';

export const eraOutcome = (f: ExaminerFacts): EraOutcome => (f.eraErrorYears <= 3 ? 'good' : f.eraErrorYears <= 10 ? 'near' : 'bad');
export function calibrationOutcome(f: ExaminerFacts): CalibrationOutcome {
  if (f.confidencePercent < 65) return 'unsure';
  const rightSide = (f.verdict === 'fiction') === (f.fictionPercent >= 50);
  if (f.brier <= 0.1 && rightSide) return 'calibrated';
  if (f.brier >= 0.35) return 'overconfident';
  return 'middling';
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

type Line = (f: ExaminerFacts) => string;
const ERA: Record<EraOutcome, Line[]> = {
  good: [
    (f) => f.eraErrorYears === 0 ? 'You named the exact year, which has upset the clerk who runs the betting pool.' : `You missed the year by ${f.eraErrorYears}, which the Bureau rounds down to competence.`,
    (f) => `${plural(f.questionsAsked, 'question')} and an era error of ${f.eraErrorYears}: the form has no box for "suspiciously good", so I drew one.`,
    (f) => `An era error of ${plural(f.eraErrorYears, 'year')} is within the tolerance of our own wall calendar.`,
    (f) => `The traveller was placed to within ${plural(f.eraErrorYears, 'year')}, and the filing cabinet has asked for your autograph.`,
    (f) => `Your dial stopped ${plural(f.eraErrorYears, 'year')} from the truth, so I have cancelled the search party.`,
    (f) => `After ${plural(f.questionsAsked, 'question')} you came within ${plural(f.eraErrorYears, 'year')}, and I have put away the red ink.`,
  ],
  near: [
    (f) => `You were ${f.eraErrorYears} years out, close enough to share a radio but not a haircut.`,
    (f) => `An error of ${f.eraErrorYears} years puts you in the right corridor, knocking on the wrong door.`,
    (f) => `${plural(f.questionsAsked, 'question')} got you to within ${f.eraErrorYears} years, a distance the canteen calls "about lunchtime".`,
    (f) => `The traveller will arrive ${f.eraErrorYears} years from home, so do remind them to pack a book.`,
    (f) => `Missing by ${f.eraErrorYears} years is a clerical matter, and I am sadly the clerk.`,
    (f) => `At ${f.eraErrorYears} years adrift, your era guess has been approved in pencil.`,
  ],
  bad: [
    (f) => `You missed by ${f.eraErrorYears} years, and the traveller would like to speak to whoever trained you.`,
    (f) => `An era error of ${f.eraErrorYears} years is not a mistake so much as a relocation programme.`,
    (f) => `The Bureau thanks you for returning this traveller ${f.eraErrorYears} years from their own front door.`,
    (f) => `After ${plural(f.questionsAsked, 'question')} the dial landed ${f.eraErrorYears} years away, where nobody was expecting visitors.`,
    (f) => `At ${f.eraErrorYears} years out, your guess has been forwarded to the Department of Other Centuries.`,
    (f) => `We checked the compass after your ${f.eraErrorYears} year miss, and the compass asked not to be involved.`,
  ],
};
const BELIEF: Record<CalibrationOutcome, Line[]> = {
  calibrated: [
    (f) => `You said "${f.verdict}" at ${f.confidencePercent}% and had every right to, which is irritatingly good practice.`,
    (f) => `Your ${f.confidencePercent}% was well placed, so the calibration needle has gone home early.`,
    (f) => `On the claim you were ${f.confidencePercent}% sure and properly so, a pairing we see less often than comets.`,
    (f) => `Being ${f.confidencePercent}% certain and correct is allowed, but please do not make the others feel bad.`,
    (f) => `Your ${f.confidencePercent}% confidence matched the file, and the file is quietly flattered.`,
  ],
  overconfident: [
    (f) => `You then called the claim ${f.verdict} at ${f.confidencePercent}%, a number the evidence has asked to be separated from.`,
    (f) => `As for being ${f.confidencePercent}% sure it was ${f.verdict}, confidence is a fine hat but it is not a map.`,
    (f) => `Your ${f.confidencePercent}% certainty has been stamped, framed and hung in the corridor as a warning.`,
    (f) => `The claim was ${f.fictionPercent}% fiction, and your ${f.confidencePercent}% for "${f.verdict}" will be sitting in the corner until it apologises.`,
    (f) => `A brave ${f.confidencePercent}% on "${f.verdict}" cost you points, which is what bravery is for.`,
  ],
  unsure: [
    (f) => `You claimed only ${f.confidencePercent}% confidence, and the Bureau respects an honest shrug.`,
    (f) => `On the claim you offered ${f.confidencePercent}%, which is a coin toss wearing a tie.`,
    (f) => `Your ${f.confidencePercent}% was modest, and modesty pays better here than being loudly wrong.`,
    (f) => `At ${f.confidencePercent}% you declined to pretend, so I have declined to shout.`,
    (f) => `A careful ${f.confidencePercent}% leaves the claim in the tray marked "ask me tomorrow".`,
  ],
  middling: [
    (f) => `Your ${f.confidencePercent}% on "${f.verdict}" was partly earned, like most pensions.`,
    (f) => `The claim was ${f.fictionPercent}% fiction, so your ${f.confidencePercent}% gets half a biscuit.`,
    (f) => `Being ${f.confidencePercent}% sure was a little generous, and generosity is normally another department.`,
    (f) => `At ${f.confidencePercent}% for "${f.verdict}" you were neither right enough to boast nor wrong enough to be interesting.`,
    (f) => `Your ${f.confidencePercent}% leaned the right way for some of the truth, which is how most truth is leaned on.`,
  ],
};
export const EXAMINER_LINES = Object.values(ERA).flat().length + Object.values(BELIEF).flat().length;

export function examinerRules(f: ExaminerFacts, rng: () => number): string {
  const one = <T>(l: T[]) => l[Math.floor(rng() * l.length) % l.length]!;
  return `${one(ERA[eraOutcome(f)])(f)} ${one(BELIEF[calibrationOutcome(f)])(f)}`;
}

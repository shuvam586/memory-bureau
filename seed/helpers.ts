import type { Category, RecordEntry, RumourEntry, Source, Testimony, Topic } from '../shared/types.ts';

/** One source: [title, url, snippet]. Snippets paraphrase or briefly quote the page. */
export type S = [title: string, url: string, snippet: string];
const src = ([title, url, snippet]: S): Source => ({ title, url, snippet });

export const rec = (
  id: string, category: Category, topics: Topic[], era: [number, number],
  text: string, recall: string, sources: [S, S],
): RecordEntry => ({
  id, type: 'record', text, recall, category, topics,
  eraStart: era[0], eraEnd: era[1], sources: sources.map(src),
});

export const fic = (
  id: string, category: Category, topics: Topic[], era: [number, number], text: string, recall: string,
): RecordEntry => ({
  id, type: 'record', text, recall, category, topics,
  eraStart: era[0], eraEnd: era[1], sources: [], speculative: true,
});

export const rum = (
  id: string, category: Category, topics: Topic[], eraTag: string, era: [number, number], fictionScore: number,
  text: string, recall: string, actualVersion: string, sources: S[],
): RumourEntry => ({
  id, type: 'rumour', text, recall, actualVersion, category, topics, eraTag,
  eraStart: era[0], eraEnd: era[1], fictionScore, sources: sources.map(src),
});

/** One answer: [question id, text, ...ids it rests on]. */
export type A = [questionId: string, text: string, ...refIds: string[]];
export const tes = (id: string, caseId: string, originYear: number, answers: A[]): Omit<Testimony, 'createdAt'> => ({
  id, caseId, originYear, origin: 'authored', status: 'approved',
  answers: answers.map(([questionId, text, ...refIds]) => ({ questionId, text, refIds })),
});

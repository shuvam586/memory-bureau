// Every write goes through one of these schemas, whichever database is in use.
import { z } from 'zod';
import { CATEGORIES, FEELINGS, TOPICS, YEAR_MAX, YEAR_MIN } from '../shared/types.ts';
import type { Entry, MemoryNode, Testimony } from '../shared/types.ts';

const id = z.string().min(1).max(80).regex(/^[\w:.-]+$/);
const year = z.number().int().min(1800).max(2100);
const playYear = z.number().int().min(YEAR_MIN).max(YEAR_MAX);
const unit = z.number().min(0).max(1);
const category = z.enum(CATEGORIES);
const topics = z.array(z.enum(TOPICS)).min(1).max(8);
const text = (max: number) => z.string().trim().min(1).max(max);
const source = z.strictObject({
  title: text(300), url: z.url({ protocol: /^https?$/ }).max(1000), snippet: text(800),
});
const ordered = (o: { eraStart: number; eraEnd: number }) => o.eraStart <= o.eraEnd;

const record = z.strictObject({
  id, type: z.literal('record'), text: text(400), recall: text(240), category, topics,
  eraStart: year, eraEnd: year, sources: z.array(source).max(2), speculative: z.boolean().optional(),
}).refine(ordered, 'eraStart is after eraEnd')
  .refine((r) => r.speculative || r.sources.length === 2, 'a factual record needs exactly 2 sources');
const rumour = z.strictObject({
  id, type: z.literal('rumour'), text: text(400), recall: text(240), actualVersion: text(600), category, topics,
  eraTag: text(40), eraStart: year, eraEnd: year, fictionScore: unit, sources: z.array(source).min(1).max(3),
}).refine(ordered, 'eraStart is after eraEnd');
const question = z.strictObject({ id, type: z.literal('question'), text: text(240), category, topics });
const caseEntry = z.strictObject({
  id, type: z.literal('case'), personaId: id, originYear: playYear, centralClaimId: id,
  claimText: text(300), note: text(600), papersStart: year, papersEnd: year,
}).refine((c) => c.papersStart <= c.papersEnd, 'papersStart is after papersEnd');
const persona = z.strictObject({
  id, type: z.literal('persona'), name: text(80), year: playYear, role: text(160), speculative: z.boolean().optional(),
});
const landingLine = z.strictObject({ id, type: z.literal('landingLine'), text: text(300) });

export const entrySchema: z.ZodType<Entry> = z.union([record, rumour, question, caseEntry, persona, landingLine]);

export const testimonySchema: z.ZodType<Testimony> = z.strictObject({
  id, caseId: id, originYear: playYear,
  answers: z.array(z.strictObject({ questionId: id, text: text(240), refIds: z.array(id).min(1).max(2) })).min(1).max(12),
  statement: text(200).optional(),
  origin: z.enum(['authored', 'player', 'reconstructed']),
  status: z.enum(['approved', 'pending']),
  createdAt: z.iso.datetime(),
});

export const nodeSchema: z.ZodType<MemoryNode> = z.strictObject({
  id, caseId: id, fictionScore: unit, belief: unit, confidence: z.number().min(0.5).max(1),
  feeling: z.enum(FEELINGS), mode: z.enum(['officer', 'traveller']),
  eraErrorYears: z.number().min(0).max(200).nullable(),
  questionsAsked: z.number().int().min(0).max(100), score: z.number().min(0).max(1000),
  isDemo: z.boolean(), createdAt: z.iso.datetime(),
});

// ---------- request bodies ----------
export const body = {
  newRound: z.strictObject({ minutes: z.union([z.literal(1), z.literal(2.5), z.literal(5)]), extendedTime: z.boolean().default(false) }),
  newTraveller: z.strictObject({ extendedTime: z.boolean().default(false) }),
  ask: z.union([
    z.strictObject({ questionId: z.string().min(1).max(80) }),
    z.strictObject({ text: z.string().trim().min(1).max(200) }),
  ]),
  crossCheck: z.strictObject({ clueId: z.string().min(1).max(80) }),
  submit: z.strictObject({
    eraGuess: z.number().min(YEAR_MIN).max(YEAR_MAX).transform(Math.round),
    verdict: z.enum(['real', 'fiction']), confidence: z.number().min(0.5).max(1), feeling: z.enum(FEELINGS),
  }),
  submitTraveller: z.strictObject({
    answers: z.array(z.strictObject({ questionId: z.string().max(80), optionId: z.string().max(80) })).max(5),
    statement: z.string().max(200).optional(),
    verdict: z.enum(['real', 'fiction']), confidence: z.number().min(0.5).max(1), feeling: z.enum(FEELINGS),
  }),
  dig: z.strictObject({ entryId: z.string().min(1).max(80) }),
};
export const query = {
  nodes: z.object({ limit: z.coerce.number().int().min(1).max(500).catch(500) }),
  library: z.object({
    q: z.string().trim().max(200).optional(), mode: z.enum(['keyword', 'fuzzy', 'meaning']).default('keyword'),
    type: z.enum(['record', 'rumour']).optional(), category: z.enum(CATEGORIES).optional(),
  }),
};

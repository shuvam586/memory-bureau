// THE CONTRACT. Shared by server, client and seed. Change only via the lead.

export const CATEGORIES = ['everyday', 'technology', 'events', 'culture'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  everyday: 'Everyday Life', technology: 'Tech', events: 'Events', culture: 'Culture',
};

export const FEELINGS = ['warm', 'uneasy', 'funny', 'nostalgic'] as const;
export type Feeling = (typeof FEELINGS)[number];

/** Topics join questions to entries so an answer always addresses its question. */
export const TOPICS = [
  'money', 'food', 'home', 'clothing', 'school', 'work', 'travel', 'phone', 'computing',
  'internet', 'gaming', 'slang', 'sport', 'space', 'news', 'film', 'music', 'tv', 'radio', 'books', 'brands',
] as const;
export type Topic = (typeof TOPICS)[number];

export const YEAR_MIN = 1940;
export const YEAR_MAX = 2035;

export interface Source { title: string; url: string; snippet: string }

// ---------- entries collection ----------
export interface RecordEntry {
  id: string; type: 'record';
  text: string;            // third-person fact, max 240 chars
  recall: string;          // first-person memory of it, max 140 chars, NEVER states a year
  category: Category; topics: Topic[];
  eraStart: number; eraEnd: number;  // years in which a person could naturally be living with this
  sources: Source[];       // exactly 2
  speculative?: boolean;   // only for post-2026 fiction: labelled, sources may be []
}
export interface RumourEntry {
  id: string; type: 'rumour';
  text: string;            // the story as people tell it
  recall: string;          // first-person version, max 140 chars, no year
  actualVersion: string;   // what is actually so
  category: Category; topics: Topic[];
  eraTag: string;          // e.g. "1990s"
  eraStart: number; eraEnd: number;
  fictionScore: number;    // 0..1, 1 = wholly fiction
  sources: Source[];       // 1..3
}
export interface QuestionEntry { id: string; type: 'question'; text: string; category: Category; topics: Topic[] }
export interface CaseEntry {
  id: string; type: 'case';
  personaId: string; originYear: number;
  centralClaimId: string;  // record or rumour id
  claimText: string;       // first person: "I clearly remember ..."
  note: string;            // persona/case note for the officer; must not give the year away
  papersStart: number; papersEnd: number; // era the smudged papers CLAIM (12-25 yrs wide). May be wrong.
}
export interface PersonaEntry {
  id: string; type: 'persona'; name: string; year: number; role: string;
  speculative?: boolean;
}
export interface LandingLineEntry { id: string; type: 'landingLine'; text: string }
export type Entry = RecordEntry | RumourEntry | QuestionEntry | CaseEntry | PersonaEntry | LandingLineEntry;
export type LibraryEntry = RecordEntry | RumourEntry;

// ---------- testimonies collection ----------
export interface TestimonyAnswer {
  questionId: string;
  text: string;            // max 240 chars, first person, no year
  refIds: string[];        // record/rumour ids this answer rests on (1..2)
}
export interface Testimony {
  id: string; caseId: string; originYear: number;
  answers: TestimonyAnswer[];                  // max 12
  statement?: string;                          // optional moderated free text, max 200
  origin: 'authored' | 'player' | 'reconstructed';
  status: 'approved' | 'pending';
  createdAt: string;                           // ISO on the wire, Date in MongoDB
}

// ---------- memoryNodes collection ----------
export type Mode = 'officer' | 'traveller';
export interface MemoryNode {
  id: string; caseId: string;
  fictionScore: number;    // x
  belief: number;          // y: stated chance it was fiction, 0..1
  confidence: number;      // 0.5..1
  feeling: Feeling; mode: Mode;
  eraErrorYears: number | null;  // null for traveller
  questionsAsked: number; score: number; // 0..1000
  isDemo: boolean; createdAt: string;
}
/** Wire shape for the Atlas: node plus what filters need. */
export interface AtlasNode extends MemoryNode { category: Category; originYear: number }
export interface AtlasResponse { nodes: AtlasNode[]; total: number; from: string | null; to: string | null }
export interface NodeDetail {
  node: AtlasNode; personaRole: string; claimText: string; actually: string; sources: Source[];
}

// ---------- status ----------
export interface Health {
  db: 'mongodb' | 'local';
  search: 'atlas' | 'local' | 'unavailable';
  ai: 'claude' | 'rules';   // rules = no model configured, deterministic composition
}
/** How a piece of generated text was made. Always shown to the player. */
export type ComposedBy = 'claude' | 'rules';

// ---------- officer round ----------
/** The officer sees QUESTIONS_DEALT questions, may ask MAX_ASKS of them, then names the year. */
export const QUESTIONS_DEALT = 10;
export const MAX_ASKS = 8;
export interface OfficerQuestion { id: string; text: string; category: Category }
export interface OfficerRound {
  roundId: string; caseNo: string;             // caseNo e.g. "BTI/2035/0417"
  persona: { id: string; name: string; role: string; speculative: boolean };
  note: string;                                // how they arrived; never gives the year away
  questions: OfficerQuestion[];                // every one answerable
}
export interface OfficerAnswer {
  questionId: string; questionText: string; category: Category;
  text: string; stamp: 'testimony' | 'player' | 'reconstructed';
  composedBy?: ComposedBy;  // for reconstructed only
}
/** asked counts the distinct questions so far. Asking one again returns the same answer and costs nothing. */
export interface AskResponse { answer: OfficerAnswer; asked: number }
export interface OfficerGuess { year: number }
export interface OfficerScore { year: number; thrift: number; total: number }  // total 0..1000
export interface RevealItem {
  entryId: string; kind: 'record' | 'rumour'; text: string; actualVersion?: string;
  fictionScore: number; speculative: boolean; sources: Source[];
}
/** The evidence behind an answer, with the years it points to. */
export interface DatedItem extends RevealItem { eraStart: number; eraEnd: number }
export interface OfficerResult {
  roundId: string; originYear: number; guess: number; errorYears: number;
  asked: number; score: OfficerScore;
  answers: { answer: OfficerAnswer; items: DatedItem[] }[];   // in the order asked
}
export interface DigResponse {
  status: 'found' | 'none' | 'unavailable';
  sources: Source[];       // max 3
  via: 'claude-web-search' | 'wikipedia'; message?: string;
}

// ---------- traveller round ----------
export interface TravellerQuestion { questionId: string; text: string; category: Category; options: { id: string; text: string }[] }
export interface TravellerRound {
  roundId: string; originYear: number;
  persona: { id: string; name: string; role: string; speculative: boolean };
  dossier: string[];       // 4-6 short lines; includes the claim, unlabelled
  claimText: string;
  questions: TravellerQuestion[];  // 5
  memoriseMs: number;      // 12000 (x1.5 extended)
  durationMs: number;      // 60000 (x1.5 extended)
}
export interface TravellerSubmission {
  answers: { questionId: string; optionId: string }[];
  statement?: string;      // max 200, optional, moderated
  verdict: 'real' | 'fiction'; confidence: number; feeling: Feeling;
}
export interface TravellerResult {
  node: AtlasNode; score: { accuracy: number; calibration: number; total: number };
  brier: number; central: RevealItem & { claimText: string };
  answers: { questionText: string; chosen: string | null; correct: boolean; right: string; item: RevealItem }[];
  testimony: { status: 'approved' | 'pending' | 'notSaved'; message: string };
}

// ---------- library ----------
export type SearchMode = 'keyword' | 'fuzzy' | 'meaning';
export interface LibraryHit { entry: LibraryEntry; score: number | null } // null when browsing
export interface LibraryResponse {
  status: 'ok' | 'searchFailed';  // searchFailed: hits hold the category browse fallback
  engine: 'atlas' | 'local' | 'browse'; hits: LibraryHit[]; total: number; message?: string;
}
export interface ApiError { error: string; code: 'bad_request' | 'not_found' | 'round_expired' | 'round_closed' | 'rate_limited' | 'server' }

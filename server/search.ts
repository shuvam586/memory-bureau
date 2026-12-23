// The local search engine. "Meaning" here is a hand-written concept map, not a language model,
// and results say engine: 'local' so nobody mistakes one for the other.
import type { LibraryEntry, QuestionEntry } from '../shared/types.ts';
import type { Catalog, LibraryQuery, Match } from './repo.ts';

const STOP = new Set(`a an the and or but if so of to in on at by for from with without about into over as is am are was were be been being
do does did done have has had having i me my mine you your yours yourself he she it its they them their we us our this that these those there here
what which who whom whose when where why how can could would should will shall may might must not no yes any some all each every more most much many
tell say said talk please ever just really like kind sort thing things stuff get got go goes going went come came use used using remember recall
know knew think thought back then day days year years old usually often still also than too very up down out off own now make made let want
favourite favorite life time times around people anyone someone something anything lot
popular famous good best big great nice new place part name own whats whos wheres hows im ive id dont doesnt didnt youre theyre thats theres lets cant wont much enjoy show give`.split(/\s+/));

/** Each line is one concept. A word may sit in several. Topic names are concepts too. */
const CONCEPTS: Record<string, string> = {
  money: 'money pay paid payment salary wage wages cash coin coins note notes rupee rupees paisa anna annas pound dollar price prices cost costs cheap expensive buy buying bought purchase shop shopping spend spent bank wallet upi card atm savings afford earn bill bills change currency market',
  food: 'food eat eating ate meal meals breakfast lunch dinner supper cook cooking cooked kitchen snack snacks drink drinks drank tea chai coffee milk sweets sweet biscuit biscuits noodles restaurant hungry taste recipe ration rations bread rice fruit chocolate cola soda tiffin dish',
  home: 'home house household room rooms kitchen furniture flat apartment chores family live lives lived living bedroom appliance fridge refrigerator electricity lamp light lights fan washing clean cleaning water stove gas neighbourhood neighbour',
  clothing: 'clothing clothes clothe wear wearing wore worn dress dressed outfit fashion shirt trousers jeans saree sari shoes shoe hat suit uniform style fabric cloth khadi',
  school: 'school class classroom lesson lessons teacher student students homework exam exams study studying studied college university pupil learn learning education slate blackboard textbook tuition childhood child kid',
  work: 'work working worked job jobs office employer employed employment boss career colleague occupation profession shift desk clerk typewriter typing paperwork business meeting meetings commute',
  travel: 'travel travelling traveled travelled journey trip commute transport transportation train trains bus buses car cars drive driving scooter bicycle cycle flight fly plane airport taxi cab ride road roads ticket station holiday vacation tram metro rickshaw',
  phone: 'phone phones telephone mobile cellphone cell smartphone call calls calling called ring text texting sms handset dial dialled trunk operator contact message messages messaging communicate communicated reach',
  computing: 'computing computer computers pc laptop software program programme programming keyboard screen disk floppy operating system file files save saved windows machine server code coding hardware ai robot assistant technology tech gadget gadgets device devices',
  internet: 'internet online web website websites site browser browse modem dialup broadband wifi email emails mail social media network search google chat forum download app apps stream connect connected connection cafe surf',
  gaming: 'gaming game games gamer play played playing console arcade nintendo video joystick handheld pokemon level toy toys pastime hobby hobbies leisure fun entertainment',
  slang: 'slang phrase phrases word words expression expressions saying sayings lingo joke jokes catchphrase meme memes cool greet greeting language speak spoke friends compliment',
  sport: 'sport sports cricket match matches team teams player players football hockey tennis olympics olympic cup world tournament stadium athlete bat batting bowl bowling win won score champion champions captain',
  space: 'space moon rocket rockets satellite orbit astronaut cosmonaut planet planets mars lunar mission launch launched isro nasa star stars telescope spacecraft',
  news: 'news headline headlines newspaper newspapers event events happened happening history historic announcement announced politics government world current affairs paper bulletin report leader minister prime president king queen ruler election politician war independence crisis celebrate celebrated',
  film: 'film films movie movies cinema theatre actor actress bollywood hollywood hero villain screen director star scene ticket watch watched line quote',
  music: 'music song songs sing singing listen listened listening band album record records cassette cassettes cd tape vinyl concert singer tune tunes playlist ipod walkman streaming dance',
  tv: 'tv television telly serial serials show shows channel channels programme programmes watch watched watching broadcast doordarshan antenna cartoon cartoons episode series evening remote',
  radio: 'radio wireless transistor station stations broadcast listen listened air bulletin tuning commentary programme',
  books: 'books book novel novels read reading author writer library comic comics story stories magazine literature character detective bookshop',
  brands: 'brands brand logo logos label company advert adverts advertisement advertisements advertising advertised ad ads mascot packaging product products slogan jingle',
};

export function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 4 && /(ss|sh|ch|x|z)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) w = undouble(w.slice(0, -3));
  else if (w.length > 4 && w.endsWith('ed')) w = undouble(w.slice(0, -2));
  else if (w.length > 5 && w.endsWith('ly')) w = w.slice(0, -2);
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1);
  return w.length > 3 ? w.replace(/y$/, 'i') : w;
}
const undouble = (w: string) => (/([bdfgmnprt])\1$/.test(w) ? w.slice(0, -1) : w);

const words = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').match(/[a-z0-9]+/g) ?? [];
export const tokens = (text: string) => words(text).filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w))).map(stem);

const conceptsOf = new Map<string, Set<string>>();
for (const [concept, list] of Object.entries(CONCEPTS)) {
  for (const w of [concept, ...list.split(' ')]) {
    const s = stem(w);
    conceptsOf.set(s, (conceptsOf.get(s) ?? new Set()).add(concept));
  }
}

const trigrams = (w: string) => {
  const p = `  ${w} `;
  return new Set(Array.from({ length: p.length - 2 }, (_, i) => p.slice(i, i + 3)));
};
/** Dice similarity of letter triples, 0 to 1. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const x = trigrams(a), y = trigrams(b);
  let shared = 0;
  for (const t of x) if (y.has(t)) shared++;
  return (2 * shared) / (x.size + y.size);
}
/** One slip of the finger: a changed, missing, extra or swapped letter. */
function oneSlip(a: string, b: string): boolean {
  const shorter = Math.min(a.length, b.length);
  if (shorter < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true;
  if (shorter < 5) return false; // "look" and "book" are different words, not slips
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
const closeness = (a: string, b: string) => Math.max(similarity(a, b), oneSlip(a, b) ? 0.8 : 0);

/** The concepts of a word, allowing for a slip when the word is not one we know. */
function conceptsFor(word: string): Set<string> {
  const known = conceptsOf.get(word);
  if (known) return known;
  let best = 0.72, found = new Set<string>();
  for (const [w, set] of conceptsOf) {
    const c = closeness(word, w);
    if (c > best) { best = c; found = set; }
  }
  return found;
}

interface Doc<T> { entry: T; counts: Map<string, number>; length: number; concepts: Set<string> }

class Index<T> {
  docs: Doc<T>[];
  df = new Map<string, number>();
  avg: number;
  constructor(entries: T[], textOf: (e: T) => string, topicsOf: (e: T) => readonly string[]) {
    this.docs = entries.map((entry) => {
      const ts = tokens(textOf(entry));
      const counts = new Map<string, number>();
      for (const t of ts) counts.set(t, (counts.get(t) ?? 0) + 1);
      for (const t of counts.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
      return { entry, counts, length: ts.length, concepts: new Set(topicsOf(entry)) };
    });
    this.avg = this.docs.reduce((n, d) => n + d.length, 0) / (this.docs.length || 1) || 1;
  }
  idf(t: string) { const n = this.df.get(t) ?? 0; return Math.log(1 + (this.docs.length - n + 0.5) / (n + 0.5)); }

  private rank(score: (d: Doc<T>) => number, min: number): Match<T>[] {
    return this.docs.map((d) => ({ entry: d.entry, score: Math.round(score(d) * 1000) / 1000 }))
      .filter((m) => m.score >= min && m.score > 0).sort((a, b) => b.score - a.score);
  }
  bm25(query: string): Match<T>[] {
    const q = [...new Set(tokens(query))];
    return this.rank((d) => q.reduce((sum, t) => {
      const tf = d.counts.get(t) ?? 0;
      return sum + (this.idf(t) * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * d.length) / this.avg));
    }, 0), 0);
  }
  fuzzy(query: string): Match<T>[] {
    const q = [...new Set(tokens(query))];
    if (!q.length) return [];
    return this.rank((d) => q.reduce((sum, t) => {
      let best = 0;
      for (const w of d.counts.keys()) best = Math.max(best, closeness(t, w));
      return sum + (best >= 0.5 ? best : 0);
    }, 0) / q.length, 0.5);
  }
  /**
   * How much of the query's meaning the document covers, 0 to 1. Words that match nothing still
   * count against it, which is what keeps gibberish and off-topic questions below the threshold.
   */
  meaning(query: string, min: number): Match<T>[] {
    const q = [...new Set(tokens(query))];
    if (!q.length) return [];
    const concepts = q.map(conceptsFor);
    return this.rank((d) => {
      let covered = 0;
      const hits = new Set<string>();
      q.forEach((t, i) => {
        let best = 0;
        for (const w of d.counts.keys()) {
          // A word we know is not a slip for another word.
          const c = t === w ? 1 : this.df.has(t) || conceptsOf.has(t) ? 0 : closeness(t, w);
          if (c >= 0.72 && c > best) { best = c; hits.add(w); }
        }
        const shared = [...concepts[i]!].some((c) => d.concepts.has(c));
        covered += Math.max(best, shared ? (PRICE.test(t) && d.concepts.has('money') ? 1 : 0.62) : 0);
      });
      // A small nudge separates documents that cover the query equally well.
      const focus = d.counts.size ? hits.size / d.counts.size : 0;
      return (covered / q.length) * 0.9 + focus * 0.1;
    }, min);
  }
}

/** "What does bread cost" is about money, whatever is being bought. */
const PRICE = /^(cost|price|pric|cheap|expens|afford)/;

export const QUESTION_MIN = 0.27;
const LIBRARY_MIN = 0.35;

export class LocalSearch {
  private q: Index<QuestionEntry>;
  private lib: Index<LibraryEntry>;
  constructor(catalog: Catalog) {
    this.q = new Index(catalog.questions, (e) => e.text, (e) => e.topics);
    this.lib = new Index(catalog.library,
      (e) => `${e.text} ${e.recall} ${e.type === 'rumour' ? e.actualVersion : ''}`, (e) => e.topics);
  }
  questions(text: string) { return this.q.meaning(text, QUESTION_MIN).slice(0, 5); }
  library({ q, mode, type, category }: LibraryQuery) {
    const hits = mode === 'keyword' ? this.lib.bm25(q) : mode === 'fuzzy' ? this.lib.fuzzy(q) : this.lib.meaning(q, LIBRARY_MIN);
    return hits.filter(({ entry: e }) => (!type || e.type === type) && (!category || e.category === category)).slice(0, 50);
  }
}

// Checks on composed text. Used on everything a model writes before a player sees it.
const DECADES = 'twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties|noughties';
const YEARISH = new RegExp(
  String.raw`(?<!\d)\d{4}(?!\d)|\b\d0s\b|['’]\d\d(?:s\b|\b)|\b(?:nineteen|twenty)[ -](?:oh|hundred|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b|\btwo thousand\b|\b(?:${DECADES})\b|\b(?:19|20|21)(?:st|th) century\b`, 'i');
export const revealsYear = (s: string) => YEARISH.test(s);
export const revealsLabel = (s: string) =>
  /\b(fictions?|fictional|fake[ds]?|false|falsehood|hoax|rumou?rs?|myths?|mandela|misremember\w*|untrue|genuine|authentic|made[- ]up|invented|never (?:happened|existed)|real memory|true memory|(?:is|was) (?:real|true))\b/i.test(s);
/** Plain single-line text, without control characters or long dashes. */
export const tidy = (s: string) => s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ')
  .replace(/\s*\u2014\s*/g, ', ').replace(/\s+/g, ' ').trim();
/** Personal contact details and links are never stored, with or without a model to ask. */
export const hasContactDetails = (s: string) =>
  /https?:|www\.|\S+@\S+|\b[\w-]+\.(?:com|net|org|in|io|co)\b|(?:\d[\s().-]?){8,}/i.test(s);
export const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;
export function shuffle<T>(list: readonly T[], rng: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

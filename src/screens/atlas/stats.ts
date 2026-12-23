// Pure filters, statistics and wording for the Memory Atlas.
import type { AtlasNode, Category, Feeling, Mode } from '../../../shared/types.ts';
import { shapeOf } from './geometry.ts';

export interface Filters { mode: Mode | 'all'; category: Category | 'all'; from: number; to: number; who: 'all' | 'player' | 'demo' }
export const NO_FILTERS: Filters = { mode: 'all', category: 'all', from: 1940, to: 2030, who: 'all' };
export const DECADES = [1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2030];
export const isFiltered = (f: Filters) => (Object.keys(NO_FILTERS) as (keyof Filters)[]).some((k) => f[k] !== NO_FILTERS[k]);
/** from and to are decade starts, both included. */
export const passes = (f: Filters) => (n: AtlasNode) =>
  (f.mode === 'all' || n.mode === f.mode) && (f.category === 'all' || n.category === f.category)
  && n.originYear >= f.from && n.originYear < f.to + 10 && (f.who === 'all' || n.isDemo === (f.who === 'demo'));

export const missOf = (n: Pick<AtlasNode, 'belief' | 'fictionScore'>) => Math.abs(n.belief - n.fictionScore);
/** Confident and wrong: at least 75% sure, and more than half the scale away from the truth. */
export const isConfidentWrong = (n: Pick<AtlasNode, 'belief' | 'fictionScore' | 'confidence'>) => n.confidence >= 0.75 && missOf(n) > 0.5;

export interface Stats { n: number; demo: number; meanMiss: number | null; confidentWrong: number; confidentWrongShare: number | null; from: string | null; to: string | null }
export function statsOf(nodes: AtlasNode[]): Stats {
  const n = nodes.length, dates = nodes.map((d) => d.createdAt).sort(), wrong = nodes.filter(isConfidentWrong).length;
  return {
    n, demo: nodes.filter((d) => d.isDemo).length,
    meanMiss: n ? nodes.reduce((s, d) => s + missOf(d), 0) / n : null,
    confidentWrong: wrong, confidentWrongShare: n ? wrong / n : null,
    from: dates[0] ?? null, to: dates[n - 1] ?? null,
  };
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
export const TRUTH_WORD = { real: 'Real', partial: 'Partly true', fiction: 'Fiction' } as const;
export const truthWords = (score: number) => {
  const s = shapeOf(score);
  return s === 'partial' ? `Partly true, about ${pct(score)} fiction` : s === 'real' ? 'Real' : 'Fiction';
};
export const beliefWords = (b: number) =>
  Math.abs(b - 0.5) < 0.005 ? 'split down the middle' : b > 0.5 ? `${pct(b)} sure it was fiction` : `${pct(1 - b)} sure it was real`;
export const missWords = (n: Pick<AtlasNode, 'belief' | 'fictionScore'>) => {
  const m = Math.round(missOf(n) * 100), dir = n.belief < n.fictionScore ? 'Believed the story' : 'Doubted the truth';
  if (m <= 20) return `Well calibrated: ${m} ${m === 1 ? 'point' : 'points'} from the truth`;
  return m <= 50 ? `${m} points from the truth, not badly lost` : `${dir}: ${m} points from the truth`;
};
export const FEELING_WORD: Record<Feeling, string> = { warm: 'Warm', uneasy: 'Uneasy', funny: 'Funny', nostalgic: 'Nostalgic' };
export const describe = (n: AtlasNode) =>
  `${n.isDemo ? 'Demo memory. ' : ''}The claim was ${truthWords(n.fictionScore).toLowerCase()}. The player was ${beliefWords(n.belief)}. Felt ${n.feeling}.`;

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const dateWords = (iso: string) => day.format(new Date(iso));
export const rangeWords = (from: string | null, to: string | null) =>
  !from || !to ? 'no dates yet' : dateWords(from) === dateWords(to) ? `filed on ${dateWords(from)}` : `filed ${dateWords(from)} to ${dateWords(to)}`;

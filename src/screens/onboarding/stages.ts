export const STAGES = ['motion', 'welcome', 'date', 'identity', 'card'] as const;
export type Stage = (typeof STAGES)[number];
export type Mode = 'officer' | 'traveller';

/** One swipe or scroll. Swiping never picks a game mode, never enters the card, and never replays the loader. */
export function step(stage: Stage, dir: 1 | -1): Stage {
  if (stage === 'card') return dir < 0 ? 'identity' : 'card';
  if (dir > 0) return stage === 'motion' ? 'welcome' : stage === 'welcome' ? 'date' : 'identity';
  return stage === 'identity' ? 'date' : stage === 'date' ? 'welcome' : stage;
}

/** Today's day and month, in 2035. 2035 has no 29 February, so leap day reads as the 28th. */
export function bureauDate(now: Date): { text: string; iso: string } {
  const m = now.getMonth() + 1;
  const d = m === 2 ? Math.min(now.getDate(), 28) : now.getDate();
  const dd = String(d).padStart(2, '0'), mm = String(m).padStart(2, '0');
  return { text: `${dd}/${mm}/2035`, iso: `2035-${mm}-${dd}` };
}

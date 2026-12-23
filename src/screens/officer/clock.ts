// The interview clock. Driven by performance.now, so throttled background tabs still land on the right second.
import { useSyncExternalStore } from 'react';

const TICK = 200;

export class RoundClock {
  remaining = 0;           // ms left, last known
  active = 0;              // ms the clock has actually run: clue fades use this, so penalties never age a clue
  private last = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private subs = new Set<() => void>();
  constructor(private onTick: () => void) {}

  get running() { return this.timer !== null; }

  private advance() {
    if (!this.timer) return;
    const now = performance.now();
    const d = now - this.last;
    this.last = now;
    this.active += d;
    this.remaining = Math.max(0, this.remaining - d);
  }
  private emit() { this.subs.forEach((f) => f()); }

  run(remainingMs?: number) {
    if (remainingMs !== undefined) this.remaining = remainingMs;
    this.last = performance.now();
    this.timer ??= setInterval(() => { this.advance(); this.emit(); this.onTick(); }, TICK);
    this.emit();
  }
  pause() {
    this.advance();
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.emit();
  }
  reset() { this.pause(); this.remaining = 0; this.active = 0; this.emit(); }

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
}

/** Subscribe to one rounded reading: the component re-renders only when that reading changes. */
export function useClock<T extends string | number | boolean>(clock: RoundClock, read: (c: RoundClock) => T): T {
  return useSyncExternalStore(clock.subscribe, () => read(clock));
}
export const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

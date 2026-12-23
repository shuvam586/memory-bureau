import { useSyncExternalStore } from 'react';

export interface Settings { reducedMotion: boolean; extendedTime: boolean; sound: boolean; atlasUnlocked: boolean }
const KEY = 'bti.settings.v1';
const systemReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const defaults: Settings = { reducedMotion: systemReduced, extendedTime: false, sound: false, atlasUnlocked: false };

let state: Settings = (() => {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return defaults; }
})();
const subs = new Set<() => void>();
const apply = () => { document.documentElement.dataset.motion = state.reducedMotion ? 'reduced' : 'full'; };
apply();

export const getSettings = () => state;
export function setSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
  apply(); subs.forEach((f) => f());
}
export const useSettings = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, getSettings);

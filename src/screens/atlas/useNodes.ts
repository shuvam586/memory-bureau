import { useCallback, useEffect, useRef, useState } from 'react';
import type { AtlasResponse } from '../../../shared/types.ts';
import { api } from '../../lib/api.ts';

const POLL_MS = 15_000;
export interface NodesState { data: AtlasResponse | null; error: string | null; updatedAt: number | null; fresh: ReadonlySet<string>; refresh: () => void }

/** Latest 500 nodes. Polls while mounted and visible; a failed poll keeps the data already on the table. */
export function useNodes(): NodesState {
  const [s, set] = useState<Omit<NodesState, 'refresh'>>({ data: null, error: null, updatedAt: null, fresh: new Set() });
  const run = useRef<() => void>(() => {});
  useEffect(() => {
    let timer = 0, ctl: AbortController | null = null, alive = true;
    const load = async () => {
      clearTimeout(timer); ctl?.abort();
      const mine = ctl = new AbortController();
      try {
        const data = await api.nodes(500, mine.signal);
        if (!alive || mine.signal.aborted) return;
        set((p) => {
          const old = p.data && new Set(p.data.nodes.map((n) => n.id));
          return { data, error: null, updatedAt: Date.now(), fresh: new Set(old ? data.nodes.filter((n) => !old.has(n.id)).map((n) => n.id) : []) };
        });
      } catch (e) {
        if (!alive || mine.signal.aborted) return;
        set((p) => ({ ...p, error: (e as Error).message }));
      }
      if (!document.hidden) timer = window.setTimeout(load, POLL_MS);
    };
    const vis = () => { if (document.hidden) { clearTimeout(timer); ctl?.abort(); } else void load(); };
    run.current = () => void load();
    if (!document.hidden) void load();
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearTimeout(timer); ctl?.abort(); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return { ...s, refresh: useCallback(() => run.current(), []) };
}

import type * as T from '../../shared/types.ts';

export class ApiFailure extends Error {
  code: T.ApiError['code'] | 'network';
  constructor(message: string, code: T.ApiError['code'] | 'network') { super(message); this.code = code; }
}

async function call<R>(path: string, body?: unknown, signal?: AbortSignal): Promise<R> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, body === undefined ? { signal } : {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiFailure('The line to the Bureau is down. Check that the server is running, then try again.', 'network');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFailure(data?.error ?? 'The Bureau could not process that. Try again.', data?.code ?? 'server');
  return data as R;
}

const id = encodeURIComponent;
export const api = {
  health: () => call<T.Health>('/health'),
  landing: () => call<{ lines: string[] }>('/landing'),
  // officer
  newRound: () => call<T.OfficerRound>('/rounds', {}),
  /** Asking the same question again returns the same answer and does not count. */
  ask: (r: string, questionId: string) => call<T.AskResponse>(`/rounds/${id(r)}/ask`, { questionId }),
  /** Idempotent: a later guess returns the first result. */
  guess: (r: string, year: number) => call<T.OfficerResult>(`/rounds/${id(r)}/guess`, { year }),
  dig: (entryId: string) => call<T.DigResponse>('/dig', { entryId }),
  // traveller
  newTraveller: (b: { extendedTime: boolean }) => call<T.TravellerRound>('/traveller', b),
  submitTraveller: (r: string, b: T.TravellerSubmission) => call<T.TravellerResult>(`/traveller/${id(r)}/submit`, b),
  // atlas + library
  nodes: (limit = 500, signal?: AbortSignal) => call<T.AtlasResponse>(`/nodes?limit=${limit}`, undefined, signal),
  node: (n: string) => call<T.NodeDetail>(`/nodes/${id(n)}`),
  library: (q: { q?: string; mode?: T.SearchMode; type?: 'record' | 'rumour'; category?: T.Category }, signal?: AbortSignal) =>
    call<T.LibraryResponse>(`/library?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`, undefined, signal),
};

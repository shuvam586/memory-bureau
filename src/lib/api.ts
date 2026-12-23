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
  questions: () => call<T.QuestionEntry[]>('/questions'),
  // officer
  newRound: (b: { minutes: T.Minutes; extendedTime: boolean }) => call<T.OfficerRound>('/rounds', b),
  start: (r: string) => call<T.StartResponse>(`/rounds/${id(r)}/start`, {}),
  ask: (r: string, b: { questionId: string } | { text: string }) => call<T.AskResponse>(`/rounds/${id(r)}/ask`, b),
  crossCheck: (r: string, clueId: string) => call<T.CrossCheckResponse>(`/rounds/${id(r)}/crosscheck`, { clueId }),
  hint: (r: string) => call<T.HintResponse>(`/rounds/${id(r)}/hint`, {}),
  /** Stops the clock. Idempotent. After this the final question is untimed. */
  close: (r: string) => call<T.Timed>(`/rounds/${id(r)}/close`, {}),
  /** Idempotent: a second submit returns the first result, never a second node. */
  submit: (r: string, b: T.OfficerSubmission) => call<T.OfficerResult>(`/rounds/${id(r)}/submit`, b),
  verdict: (r: string) => call<T.ExaminerVerdict>(`/rounds/${id(r)}/verdict`),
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

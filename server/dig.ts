// "Dig deeper": up to three public web sources for one item. Only the item's own public text is sent out.
import type { DigResponse, LibraryEntry, Source } from '../shared/types.ts';
import type { Ai } from './ai.ts';
import { tokens } from './search.ts';
import { tidy } from './text.ts';

const canonical = (url: string) => {
  try { const u = new URL(url); return `${u.hostname.replace(/^(www|m)\./, '').replace(/\.m\./, '.')}${decodeURIComponent(u.pathname).replace(/\/$/, '')}`.toLowerCase(); }
  catch { return url; }
};
const decode = (html: string) => tidy(html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));

const DULL = new Set(('the a an in on at of it its he she they this that these there from by for with and but or not no most many some people person '
  + 'january february march april may june july august september october november december indian india american british first new was were is are as when while during after before until one two').split(' '));

/** Names first, then the longest plain words: what a librarian would type. */
export function searchTerms(entry: LibraryEntry): string[] {
  const words = entry.text.replace(/['’]s\b/g, '').match(/[\p{L}][\p{L}\p{N}'’&-]*/gu) ?? [];
  const useful = words.filter((w) => !DULL.has(w.toLowerCase()) && w.length > 2);
  const names = useful.filter((w) => /^\p{Lu}/u.test(w));
  const plain = useful.filter((w) => !/^\p{Lu}/u.test(w) && w.length > 4).sort((a, b) => b.length - a.length);
  return [...new Set([...names, ...plain])].slice(0, 7);
}

export type Fetch = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{ ok: boolean; status?: number; headers?: Headers; json(): Promise<unknown> }>;

async function wikipedia(entry: LibraryEntry, known: Set<string>, fetcher: Fetch): Promise<Source[]> {
  const subject = new Set(tokens(entry.text));
  // Any of the words may match; Wikipedia ranks pages that hold more of them first.
  const params = new URLSearchParams({
    action: 'query', list: 'search', format: 'json', formatversion: '2', srlimit: '20', srprop: 'snippet',
    srsearch: searchTerms(entry).map((t) => `"${t.replace(/"/g, '')}"`).join(' OR '),
  });
  const ask = () => fetcher(`https://en.wikipedia.org/w/api.php?${params}`, {
    headers: { 'user-agent': 'MemoryBureauGame/1.0 (browser game; source lookup)', accept: 'application/json' }, signal: AbortSignal.timeout(6000),
  });
  let res = await ask();
  // When Wikipedia asks for a short pause, take it once. Anything longer counts as no answer.
  const wait = Number(res.headers?.get('retry-after') ?? NaN);
  if (res.status === 429 && wait >= 0 && wait <= 5) {
    await new Promise((done) => setTimeout(done, wait * 1000 + 250));
    res = await ask();
  }
  if (!res.ok) throw new Error('Wikipedia did not answer');
  const hits = ((await res.json()) as { query?: { search?: { title: string; snippet: string }[] } }).query?.search ?? [];
  return hits.flatMap((h) => {
    const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':')}`;
    const snippet = decode(h.snippet);
    const title = tokens(h.title);
    const shared = [...new Set([...title, ...tokens(snippet)])].filter((t) => subject.has(t)).length;
    // The page's own name must be about this item, not merely mention it.
    const named = title.filter((t) => subject.has(t)).length / (title.length || 1);
    return snippet && shared >= 3 && named > 0.5 && !known.has(canonical(url))
      ? [{ rank: shared + 2 * named, source: { title: `${h.title} (Wikipedia)`, url, snippet: snippet.slice(0, 300) } }] : [];
  }).sort((x, y) => y.rank - x.rank).slice(0, 3).map((x) => x.source);
}

export class Digger {
  private cache = new Map<string, Promise<DigResponse>>();
  private ai: Ai;
  private fetcher: Fetch;
  constructor(ai: Ai, fetcher: Fetch = fetch) { this.ai = ai; this.fetcher = fetcher; }

  dig(entry: LibraryEntry): Promise<DigResponse> {
    const running = this.cache.get(entry.id);
    if (running) return running;
    const job = this.run(entry);
    this.cache.set(entry.id, job);
    job.then((r) => { if (r.status === 'unavailable') this.cache.delete(entry.id); });
    return job;
  }
  private async run(entry: LibraryEntry): Promise<DigResponse> {
    if (entry.type === 'record' && entry.speculative) {
      return { status: 'none', sources: [], via: 'wikipedia', message: 'This item is speculative fiction about the future, so there is nothing on the public web to dig up.' };
    }
    const known = new Set(entry.sources.map((s) => canonical(s.url)));
    if (this.ai.enabled) {
      const found = await this.ai.webSources(entry, new Set(entry.sources.map((s) => s.url)));
      const sources = found?.filter((s) => !known.has(canonical(s.url)));
      if (sources?.length) return { status: 'found', sources, via: 'claude-web-search' };
    }
    try {
      const sources = await wikipedia(entry, known, this.fetcher);
      return sources.length ? { status: 'found', sources, via: 'wikipedia' }
        : { status: 'none', sources: [], via: 'wikipedia', message: 'We dug, and found nothing beyond the sources already on file.' };
    } catch {
      return { status: 'unavailable', sources: [], via: 'wikipedia', message: 'The outside archive did not answer. The sources already on file still stand. Try again shortly.' };
    }
  }
}

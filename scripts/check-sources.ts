/**
 * Fetches every cited URL and reports its status and page title.
 * Exits 1 if any page is dead (404, 410 or an unknown host). Pages that refuse robots, time out or have a bad
 * moment are listed apart, to be opened by hand. A 200 only shows that the page exists: the snippets were
 * checked against the text by a person or an agent reading the passage, not by this script.
 *
 *   node scripts/check-sources.ts
 */
import { records, rumours } from '../seed/index.ts';

type State = 'ok' | 'blocked' | 'dead' | 'unsure';
interface Result { url: string; ids: string[]; state: State; status: string; title: string }

const HEADERS = { 'user-agent': 'Mozilla/5.0 (compatible; citation-check/1.0)', accept: 'text/html,*/*', 'accept-language': 'en' };
const TIMEOUT_MS = 30_000;
const WORKERS = 6;
const SAME_HOST_GAP_MS = 400;

const cited = new Map<string, string[]>();
for (const e of [...records, ...rumours]) for (const s of e.sources) cited.set(s.url, [...(cited.get(s.url) ?? []), e.id]);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const titleOf = (html: string) =>
  (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 90);

/** The cause is nested when fetch fails, so dig for the first error code. */
const codeOf = (e: unknown): string => {
  for (let x = e as { code?: string; name?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x) if (x.code) return String(x.code);
  return (e as Error)?.name ?? 'error';
};

async function once(url: string): Promise<Omit<Result, 'url' | 'ids'>> {
  try {
    const res = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
    const title = titleOf(await res.text());
    const status = String(res.status);
    if (res.ok) return { state: 'ok', status, title };
    if (res.status === 404 || res.status === 410) return { state: 'dead', status, title };
    if ([401, 403, 406, 429, 451].includes(res.status)) return { state: 'blocked', status, title };
    return { state: 'unsure', status, title };
  } catch (e) {
    const code = codeOf(e);
    return { state: code === 'ENOTFOUND' ? 'dead' : 'unsure', status: code, title: '' };
  }
}

async function check(url: string): Promise<Result> {
  let r = await once(url);
  if (r.state === 'unsure' || r.status === '429') { await sleep(4000); r = await once(url); }
  return { url, ids: cited.get(url)!, ...r };
}

// One queue per host, so no site is hit by several workers at once.
const hosts = new Map<string, string[]>();
for (const url of cited.keys()) { const h = new URL(url).host; hosts.set(h, [...(hosts.get(h) ?? []), url]); }
const queue = [...hosts.values()].sort((a, b) => b.length - a.length);
const results: Result[] = [];
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let urls = queue.shift(); urls; urls = queue.shift()) {
    for (const url of urls) { results.push(await check(url)); await sleep(SAME_HOST_GAP_MS); }
  }
}));

const show = (state: State, heading: string) => {
  const rows = results.filter((r) => r.state === state);
  if (!rows.length) return;
  console.log(`\n${heading} (${rows.length})`);
  for (const r of rows.sort((a, b) => a.url.localeCompare(b.url))) console.log(`  [${r.status}] ${r.url}\n      ${r.title || '(no title)'}  <- ${r.ids.join(', ')}`);
};
show('ok', 'Reachable');
show('blocked', 'Blocked, check by hand');
show('unsure', 'No clear answer, check by hand');
show('dead', 'DEAD, replace these');

const n = (s: State) => results.filter((r) => r.state === s).length;
console.log(`\n${results.length} URLs: ${n('ok')} reachable, ${n('blocked')} blocked, ${n('unsure')} unclear, ${n('dead')} dead.`);
process.exitCode = n('dead') ? 1 : 0;

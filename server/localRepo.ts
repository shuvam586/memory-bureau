// No database: seed data in memory, player rows in DATA_DIR as JSON.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MemoryNode, Testimony } from '../shared/types.ts';
import { Catalog, ELIGIBLE_AGE_MS, PENDING_TTL_MS, type Repo } from './repo.ts';
import { LocalSearch } from './search.ts';
import { nodeSchema, testimonySchema } from './validate.ts';

export interface SeedData {
  entries: readonly unknown[];
  testimonies: readonly Omit<Testimony, 'createdAt'>[];
  demoNodes: readonly (Omit<MemoryNode, 'createdAt'> & { ageHours: number })[];
}
/** Seed rows carry relative ages; this gives them dates. Shared with scripts/seed.ts. */
export function stampSeed(seed: SeedData, now: number) {
  return {
    testimonies: seed.testimonies.map((t) => ({ ...t, createdAt: new Date(now - 2 * 86_400_000).toISOString() })),
    nodes: seed.demoNodes.map(({ ageHours, ...n }) => ({ ...n, createdAt: new Date(now - ageHours * 3_600_000).toISOString() })),
  };
}

const MAX_KEPT = 5000;

/** Writes to a temporary file, then renames, so a crash never leaves half a file. */
async function writeAtomic(path: string, data: unknown) {
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(data));
  for (let attempt = 0; ; attempt++) {
    try { return await rename(tmp, path); }
    catch (e) {
      if (attempt >= 5) throw e; // Windows briefly locks files that a scanner is reading
      await new Promise((r) => setTimeout(r, 20 * 2 ** attempt));
    }
  }
}

async function readRows<T>(path: string, parse: (row: unknown) => T | null): Promise<T[]> {
  let raw: string;
  try { raw = await readFile(path, 'utf8'); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) throw new Error('not a list');
    return rows.map(parse).filter((r) => r !== null);
  } catch {
    const aside = `${path}.unreadable-${Date.now()}`;
    await rename(path, aside);
    console.warn(`[data] ${path} could not be read. It was kept as ${aside} and a fresh file will be started.`);
    return [];
  }
}

export async function openLocalRepo(seed: SeedData, dataDir: string, now: () => number = Date.now): Promise<Repo> {
  const catalog = new Catalog(seed.entries);
  const search = new LocalSearch(catalog);
  await mkdir(dataDir, { recursive: true });
  const nodesPath = join(dataDir, 'nodes.json');
  const testimoniesPath = join(dataDir, 'testimonies.json');

  const stamped = stampSeed(seed, now());
  const checked = <T>(rows: unknown[], parse: (r: unknown) => T | null, what: string) => rows.map((r) => {
    const ok = parse(r);
    if (!ok) catalog.problems.push(`${what} ${(r as { id?: string }).id}: invalid`);
    return ok;
  }).filter((r) => r !== null);
  const parseNode = (r: unknown) => nodeSchema.safeParse(r).data ?? null;
  const parseTestimony = (r: unknown) => testimonySchema.safeParse(r).data ?? null;
  const seedNodes = checked(stamped.nodes, parseNode, 'demo node');
  const seedTestimonies = checked(stamped.testimonies, parseTestimony, 'testimony');

  let nodes = await readRows(nodesPath, parseNode);
  let testimonies = await readRows(testimoniesPath, parseTestimony);
  // The same rule as MongoDB's TTL index: only pending rows expire.
  const live = (t: Testimony) => t.status !== 'pending' || now() - Date.parse(t.createdAt) < PENDING_TTL_MS;

  let writes: Promise<unknown> = Promise.resolve();
  const inOrder = (job: () => Promise<void>) => {
    const run = writes.then(job);
    writes = run.catch(() => {});
    return run;
  };
  const known = (n: MemoryNode) => !!catalog.caseOf(n.caseId);
  const allNodes = () => [...nodes, ...seedNodes].filter(known).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    kind: 'local',
    catalog,
    searchState: async () => 'local',
    searchQuestions: async (text) => search.questions(text),
    searchLibrary: async (q) => search.library(q),
    eligibleTestimonies: async (caseId) => [...seedTestimonies, ...testimonies].filter((t) =>
      t.caseId === caseId && t.status === 'approved' && now() - Date.parse(t.createdAt) > ELIGIBLE_AGE_MS),
    addTestimony: (raw) => {
      const t = testimonySchema.parse(raw);
      return inOrder(async () => {
        const next = [...testimonies.filter((x) => x.id !== t.id && live(x)), t].slice(-MAX_KEPT);
        await writeAtomic(testimoniesPath, next);
        testimonies = next;
      });
    },
    addNode: (raw) => {
      const n = nodeSchema.parse(raw);
      return inOrder(async () => {
        if (nodes.some((x) => x.id === n.id)) return;
        const next = [...nodes, n].slice(-MAX_KEPT);
        await writeAtomic(nodesPath, next);
        nodes = next;
      });
    },
    recentNodes: async (limit) => {
      const all = allNodes();
      return { nodes: all.slice(0, limit), total: all.length };
    },
    node: async (id) => allNodes().find((n) => n.id === id) ?? null,
    close: async () => { await writes; },
  };
}

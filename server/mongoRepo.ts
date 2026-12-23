// MongoDB Atlas: exactly three collections, entries, testimonies and memoryNodes.
// Index and query shapes follow the MongoDB docs for Automated Embedding (type autoEmbed) and $search.
// NOTE: written from the documentation and unit tested with fakes. Not yet run against a live cluster.
import { MongoClient, type Collection, type Db, type Document } from 'mongodb';
import type { Entry, LibraryEntry, MemoryNode, QuestionEntry, Testimony } from '../shared/types.ts';
import { Catalog, ELIGIBLE_AGE_MS, PENDING_TTL_MS, type LibraryQuery, type Match, type Repo } from './repo.ts';
import { entrySchema, nodeSchema, testimonySchema } from './validate.ts';

type Row = Document & { _id: string };
export const TEXT_INDEX = 'entries_text';
export const VECTOR_INDEX = 'entries_meaning';
export const EMBED_MODEL = 'voyage-4';

export const SEARCH_INDEXES = [
  {
    name: TEXT_INDEX, type: 'search',
    definition: { mappings: { dynamic: false, fields: {
      text: { type: 'string' }, recall: { type: 'string' }, actualVersion: { type: 'string' },
      type: { type: 'token' }, category: { type: 'token' },
    } } },
  },
  {
    name: VECTOR_INDEX, type: 'vectorSearch',
    definition: { fields: [
      { type: 'autoEmbed', modality: 'text', path: 'text', model: EMBED_MODEL },
      { type: 'filter', path: 'type' }, { type: 'filter', path: 'category' },
    ] },
  },
];

// ---------- rows ----------
export const toRow = <T extends { id: string }>({ id, ...rest }: T): Row => ({ _id: id, ...rest });
const fromRow = ({ _id, score: _score, ...rest }: Row) => ({ id: _id, ...rest });
const withDate = (row: Row): Row => ({ ...row, createdAt: new Date(row.createdAt as string) });
export const entryRow = (e: unknown) => toRow(entrySchema.parse(e));
export const testimonyRow = (t: unknown) => withDate(toRow(testimonySchema.parse(t)));
export const nodeRow = (n: unknown) => withDate(toRow(nodeSchema.parse(n)));
const iso = (row: Row) => ({ ...fromRow(row), createdAt: (row.createdAt as Date).toISOString() });

export async function ensureIndexes(db: Db) {
  await db.collection('entries').createIndex({ type: 1, category: 1 });
  await db.collection('testimonies').createIndex({ caseId: 1, status: 1, createdAt: -1 });
  await db.collection('testimonies').createIndex({ createdAt: 1 }, {
    name: 'pending_ttl', expireAfterSeconds: PENDING_TTL_MS / 1000, partialFilterExpression: { status: 'pending' },
  });
  await db.collection('memoryNodes').createIndex({ createdAt: -1 });
}

// ---------- search pipelines ----------
const filterOf = (q: Pick<LibraryQuery, 'type' | 'category'>) => ({
  type: q.type ?? { $in: ['record', 'rumour'] }, ...(q.category ? { category: q.category } : {}),
});
export const vectorPipeline = (query: string, filter: Document, limit: number): Document[] => [
  { $vectorSearch: { index: VECTOR_INDEX, path: 'text', query, filter, numCandidates: limit * 20, limit } },
  { $addFields: { score: { $meta: 'vectorSearchScore' } } },
];
export const textPipeline = (q: LibraryQuery, limit: number): Document[] => [
  { $search: { index: TEXT_INDEX, compound: {
    must: [{ text: {
      query: q.q, path: ['text', 'recall', 'actualVersion'],
      ...(q.mode === 'fuzzy' ? { fuzzy: { maxEdits: 2, prefixLength: 1 } } : {}),
    } }],
    filter: [
      { in: { path: 'type', value: q.type ? [q.type] : ['record', 'rumour'] } },
      ...(q.category ? [{ equals: { path: 'category', value: q.category } }] : []),
    ],
  } } },
  { $limit: limit },
  { $addFields: { score: { $meta: 'searchScore' } } },
];

export interface MongoOptions {
  now?: () => number;
  /** Lowest vectorSearchScore (0 to 1) that counts as the same question. */
  questionMin?: number;
}

export async function mongoRepoFromDb(db: Db, o: MongoOptions = {}, close = async () => {}): Promise<Repo> {
  const now = o.now ?? Date.now;
  const questionMin = o.questionMin ?? 0.75;
  const entries = db.collection<Row>('entries');
  const testimonies = db.collection<Row>('testimonies');
  const nodes = db.collection<Row>('memoryNodes');
  const catalog = new Catalog((await entries.find({}).toArray()).map(fromRow));
  const caseIds = catalog.cases.map((c) => c.id);

  const run = async <T extends Entry>(pipeline: Document[]): Promise<Match<T>[]> => {
    const rows = await entries.aggregate<Row>(pipeline, { maxTimeMS: 5000 }).toArray();
    return rows.flatMap((r) => {
      const entry = catalog.byId.get(r._id) as T | undefined;
      return entry ? [{ entry, score: Number(r.score) }] : [];
    });
  };
  const insertOnce = async (c: Collection<Row>, { _id, ...row }: Row) => {
    await c.updateOne({ _id }, { $setOnInsert: row }, { upsert: true });
  };

  let state: { at: number; value: 'atlas' | 'unavailable' } | null = null;
  return {
    kind: 'mongodb',
    catalog,
    searchState: async () => {
      if (state && now() - state.at < 60_000) return state.value;
      let value: 'atlas' | 'unavailable' = 'unavailable';
      try {
        const found = await entries.listSearchIndexes().toArray() as { name?: string; queryable?: boolean }[];
        if ([TEXT_INDEX, VECTOR_INDEX].every((n) => found.some((i) => i.name === n && i.queryable))) value = 'atlas';
      } catch { /* a cluster without search says so here */ }
      state = { at: now(), value };
      return value;
    },
    searchQuestions: async (text) =>
      (await run<QuestionEntry>(vectorPipeline(text, { type: 'question' }, 5))).filter((m) => m.score >= questionMin),
    searchLibrary: (q) => run<LibraryEntry>(q.mode === 'meaning' ? vectorPipeline(q.q, filterOf(q), 30) : textPipeline(q, 50)),
    eligibleTestimonies: async (caseId) => (await testimonies.find({
      caseId, status: 'approved', createdAt: { $lt: new Date(now() - ELIGIBLE_AGE_MS) },
    }).sort({ createdAt: -1 }).limit(50).toArray()).map((r) => iso(r) as unknown as Testimony),
    addTestimony: async (t) => insertOnce(testimonies, testimonyRow(t)),
    addNode: async (n) => insertOnce(nodes, nodeRow(n)),
    recentNodes: async (limit) => {
      const known = { caseId: { $in: caseIds } };
      const [rows, total] = await Promise.all([
        nodes.find(known).sort({ createdAt: -1 }).limit(limit).toArray(), nodes.countDocuments(known),
      ]);
      return { nodes: rows.map((r) => iso(r) as unknown as MemoryNode), total };
    },
    node: async (id) => {
      const row = await nodes.findOne({ _id: id });
      return row && catalog.caseOf(row.caseId as string) ? iso(row) as unknown as MemoryNode : null;
    },
    close,
  };
}

export async function connectMongo(uri: string, dbName?: string) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, appName: 'memory-bureau' });
  try {
    await client.connect();
    const db = client.db(dbName || 'memory_bureau');
    await db.command({ ping: 1 });
    return { client, db };
  } catch (e) {
    await client.close().catch(() => {});
    // The driver's message can include host names but never the password.
    throw new Error(`MONGODB_URI is set but MongoDB could not be reached (${(e as Error).message}). `
      + 'Check the address, password and Atlas network access list, or remove MONGODB_URI to run on local data.');
  }
}

export async function openMongoRepo(uri: string, dbName: string | undefined, o: MongoOptions): Promise<Repo> {
  const { client, db } = await connectMongo(uri, dbName);
  try {
    await ensureIndexes(db);
    const repo = await mongoRepoFromDb(db, o, () => client.close());
    if (!repo.catalog.cases.length) throw new Error('MongoDB is connected but holds no cases. Run "npm run seed" first.');
    return repo;
  } catch (e) { await client.close(); throw e; }
}

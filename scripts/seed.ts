// Puts the seed data and indexes into MongoDB. Safe to repeat: it only ever writes rows from seed/,
// by id, and never reads, changes or deletes a player's node or testimony.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import type { Collection, Db, Document } from 'mongodb';
import { stampSeed, type SeedData } from '../server/localRepo.ts';
import { connectMongo, ensureIndexes, entryRow, nodeRow, SEARCH_INDEXES, testimonyRow } from '../server/mongoRepo.ts';
import { Catalog } from '../server/repo.ts';
import { seedData } from '../server/seedData.ts';

type Row = Document & { _id: string };

export async function seedDatabase(db: Db, seed: SeedData, now = Date.now()) {
  // Check everything before writing anything.
  const { problems } = new Catalog(seed.entries);
  if (problems.length) throw new Error(`The seed data has ${problems.length} problems, so nothing was written:\n  ${problems.join('\n  ')}`);
  const stamped = stampSeed(seed, now);
  const rows = {
    entries: seed.entries.map(entryRow), testimonies: stamped.testimonies.map(testimonyRow), memoryNodes: stamped.nodes.map(nodeRow),
  };
  for (const [name, list] of Object.entries(rows)) {
    if (!list.length) continue;
    const c: Collection<Row> = db.collection<Row>(name);
    await c.bulkWrite(list.map(({ _id, ...row }) => ({ replaceOne: { filter: { _id }, replacement: row, upsert: true } })), { ordered: false });
    console.log(`${name}: ${list.length} seed rows in place`);
  }
  await ensureIndexes(db);
  console.log('Indexes in place, including the 7-day expiry for pending testimonies');
}

async function seedSearch(db: Db) {
  const entries = db.collection('entries');
  const existing = new Set((await entries.listSearchIndexes().toArray()).map((i) => (i as { name: string }).name));
  for (const index of SEARCH_INDEXES) {
    // An existing index is left alone: rebuilding it would embed, and bill for, every entry again.
    if (existing.has(index.name)) { console.log(`Atlas Search index ${index.name}: already there`); continue; }
    await entries.createSearchIndex(index);
    console.log(`Atlas Search index ${index.name}: requested`);
  }
  console.log('Atlas builds search indexes in the background. /api/health shows search: "atlas" once both are ready.');
}

async function main() {
  config({ path: resolve(fileURLToPath(import.meta.url), '../../.env'), quiet: true });
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set. Without it the game runs on local data and needs no seeding.');
  const { client, db } = await connectMongo(process.env.MONGODB_URI, process.env.MONGODB_DB);
  try {
    await seedDatabase(db, seedData);
    try { await seedSearch(db); }
    catch (e) {
      console.error(`The data is seeded, but the search indexes could not be created: ${(e as Error).message}\n`
        + 'Typed questions and library search will say they are unavailable until this is fixed. Run "npm run seed" again after fixing it.');
      process.exitCode = 1;
    }
  } finally { await client.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e: Error) => { console.error(e.message); process.exitCode = 1; });
}

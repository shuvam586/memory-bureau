import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { Ai, claudeFromEnv } from './ai.ts';
import { createApp } from './app.ts';
import { openLocalRepo } from './localRepo.ts';
import { openMongoRepo } from './mongoRepo.ts';
import { seedData } from './seedData.ts';

const root = resolve(fileURLToPath(import.meta.url), '../..');
config({ path: resolve(root, '.env'), quiet: true });
const env = process.env;

async function main() {
  const questionMin = Number(env.QUESTION_MATCH_MIN);
  const repo = env.MONGODB_URI
    ? await openMongoRepo(env.MONGODB_URI, env.MONGODB_DB, questionMin > 0 && questionMin < 1 ? { questionMin } : {})
    : await openLocalRepo(seedData, resolve(root, env.DATA_DIR || '.data'));
  const { problems, cases } = repo.catalog;
  if (problems.length) console.warn(`[data] ${problems.length} rows were left out:\n  ${problems.slice(0, 20).join('\n  ')}`);

  const ai = new Ai({ client: claudeFromEnv(env), model: env.CLAUDE_MODEL });
  const app = createApp({ repo, ai, distDir: resolve(root, 'dist'), trustProxy: env.TRUST_PROXY === '1' });
  const host = env.HOST || '127.0.0.1', port = Number(env.PORT || 8787);
  const server = app.listen(port, host, (err?: Error) => {
    if (err) { console.error(`Could not listen on ${host}:${port}: ${err.message}`); process.exit(1); }
    console.log(`Bureau open at http://${host}:${port} (data: ${repo.kind}, writing: ${ai.enabled ? 'Claude' : 'rules'}, ${cases.length} cases)`);
  });
  const stop = () => {
    setTimeout(() => process.exit(0), 3000).unref();
    server.close(() => { void repo.close().then(() => process.exit(0)); });
    server.closeIdleConnections();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((e: Error) => { console.error(`The Bureau could not open: ${e.message}`); process.exit(1); });

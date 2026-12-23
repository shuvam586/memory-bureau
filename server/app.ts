import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { z } from 'zod';
import type * as T from '../shared/types.ts';
import type { Ai } from './ai.ts';
import { atlasNode, Dealer, nodeDetail } from './cases.ts';
import { Digger, type Fetch } from './dig.ts';
import { HttpError } from './errors.ts';
import { Officer } from './officer.ts';
import type { Repo } from './repo.ts';
import { Traveller } from './traveller.ts';
import { body, query } from './validate.ts';

/** Requests per minute for each address. */
export const LIMITS = { all: 600, rounds: 60, typed: 60, ai: 40, dig: 10 };
export interface AppOptions {
  repo: Repo; ai: Ai; now?: () => number; rng?: () => number; fetcher?: Fetch;
  distDir?: string; trustProxy?: boolean; limits?: Partial<typeof LIMITS>;
}

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; "
  + "connect-src 'self'; media-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

function limiter(perMinute: number, now: () => number) {
  const seen = new Map<string, { count: number; until: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const t = now();
    if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= t) seen.delete(k);
    const key = req.ip ?? 'unknown';
    let slot = seen.get(key);
    if (!slot || slot.until <= t) seen.set(key, (slot = { count: 0, until: t + 60_000 }));
    if (++slot.count <= perMinute) { next(); return; }
    const wait = Math.ceil((slot.until - t) / 1000);
    res.setHeader('Retry-After', String(wait));
    next(new HttpError(429, 'rate_limited', `The queue is full. Take a seat and try again in ${wait} seconds.`));
  };
}

function read<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  const where = r.error.issues[0]?.path.join('.');
  throw new HttpError(400, 'bad_request', `The form was filled in wrongly${where ? ` at "${where}"` : ''}. Check it and try again.`);
}

export function createApp(o: AppOptions) {
  const { repo, ai } = o;
  const { catalog } = repo;
  const now = o.now ?? Date.now;
  const rng = o.rng ?? Math.random;
  const max = { ...LIMITS, ...o.limits };
  const officer = new Officer({ repo, ai, now, rng, dealer: new Dealer(rng) });
  const traveller = new Traveller({ repo, ai, now, rng, dealer: new Dealer(rng) });
  const digger = new Digger(ai, o.fetcher);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', o.trustProxy ? 1 : false);
  app.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const api = express.Router();
  api.use((_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  api.use(limiter(max.all, now));
  api.use(express.json({ limit: '10kb' }));
  const roundLimit = limiter(max.rounds, now), typedLimit = limiter(max.typed, now);
  const aiLimit = limiter(max.ai, now), digLimit = limiter(max.dig, now);
  const id = (req: Request) => String(req.params.id);

  api.get('/health', async (_req, res) => {
    const health: T.Health = { db: repo.kind, search: await repo.searchState(), ai: ai.enabled ? 'claude' : 'rules' };
    res.json(health);
  });
  api.get('/landing', (_req, res) => { res.json({ lines: catalog.landing }); });
  api.get('/questions', (_req, res) => { res.json(catalog.questions); });

  // ---------- officer ----------
  api.post('/rounds', roundLimit, async (req, res) => {
    const b = read(body.newRound, req.body);
    res.status(201).json(await officer.create(b.minutes, b.extendedTime));
  });
  api.post('/rounds/:id/start', (req, res) => { res.json(officer.start(id(req))); });
  api.post('/rounds/:id/ask', (req, res, next) => { if (req.body?.text === undefined) next(); else typedLimit(req, res, next); },
    async (req, res) => { res.json(await officer.ask(id(req), read(body.ask, req.body))); });
  api.post('/rounds/:id/crosscheck', async (req, res) => { res.json(await officer.crossCheck(id(req), read(body.crossCheck, req.body).clueId)); });
  api.post('/rounds/:id/hint', aiLimit, async (req, res) => { res.json(await officer.hint(id(req))); });
  api.post('/rounds/:id/close', (req, res) => { res.json(officer.close(id(req))); });
  api.post('/rounds/:id/submit', async (req, res) => { res.json(await officer.submit(id(req), read(body.submit, req.body))); });
  api.get('/rounds/:id/verdict', aiLimit, async (req, res) => { res.json(await officer.verdict(id(req))); });
  api.post('/dig', digLimit, async (req, res) => {
    const entry = catalog.item(read(body.dig, req.body).entryId);
    if (!entry) throw new HttpError(404, 'not_found', 'That item is not in the archive.');
    res.json(await digger.dig(entry));
  });

  // ---------- traveller ----------
  api.post('/traveller', roundLimit, async (req, res) => {
    res.status(201).json(await traveller.create(read(body.newTraveller, req.body).extendedTime));
  });
  api.post('/traveller/:id/submit', aiLimit, async (req, res) => {
    res.json(await traveller.submit(id(req), read(body.submitTraveller, req.body)));
  });

  // ---------- atlas and library ----------
  api.get('/nodes', async (req, res) => {
    const found = await repo.recentNodes(read(query.nodes, req.query).limit);
    const nodes = found.nodes.map((n) => atlasNode(n, catalog)).filter((n) => n !== null);
    const out: T.AtlasResponse = { nodes, total: found.total, from: nodes.at(-1)?.createdAt ?? null, to: nodes[0]?.createdAt ?? null };
    res.json(out);
  });
  api.get('/nodes/:id', async (req, res) => {
    const node = await repo.node(id(req));
    const detail = node && nodeDetail(node, catalog);
    if (!detail) throw new HttpError(404, 'not_found', 'That memory is no longer in the Atlas.');
    res.json(detail);
  });
  api.get('/library', async (req, res) => {
    const { q, mode, type, category } = read(query.library, req.query);
    const browse = () => catalog.library.filter((e) => (!type || e.type === type) && (!category || e.category === category))
      .map((entry) => ({ entry, score: null }));
    let out: T.LibraryResponse;
    if (!q) {
      const hits = browse();
      out = { status: 'ok', engine: 'browse', hits, total: hits.length };
    } else {
      try {
        const hits = await repo.searchLibrary({ q, mode, type, category });
        out = { status: 'ok', engine: repo.kind === 'mongodb' ? 'atlas' : 'local', hits, total: hits.length };
      } catch (e) {
        console.warn(`[search] library search failed: ${(e as Error).name}`);
        const hits = browse();
        out = { status: 'searchFailed', engine: 'browse', hits, total: hits.length, message: 'Search is not answering right now. These are the shelves as they stand, not search results.' };
      }
    }
    res.json(out);
  });
  api.use((_req, _res, next) => { next(new HttpError(404, 'not_found', 'There is no such counter at the Bureau.')); });
  app.use('/api', api);

  // ---------- the built site ----------
  if (o.distDir && existsSync(join(o.distDir, 'index.html'))) {
    const root = o.distDir;
    app.use('/assets', express.static(join(root, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(root, { index: false }));
    app.get('/{*path}', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile('index.html', { root }); });
  }

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) { next(err); return; }
    let e: HttpError;
    const status = (err as { status?: number } | null)?.status;
    if (err instanceof HttpError) e = err;
    else if (status === 413) e = new HttpError(413, 'bad_request', 'That form is too large for the slot. Shorten it and try again.');
    else if (status === 404) e = new HttpError(404, 'not_found', 'That file is not here.');
    else if (status && status >= 400 && status < 500) e = new HttpError(400, 'bad_request', 'The form could not be read. Try again.');
    else {
      console.error('[server]', err);
      e = new HttpError(500, 'server', 'Something jammed at the Bureau. It was not you. Try again.');
    }
    const out: T.ApiError = { error: e.message, code: e.code };
    res.status(e.status).json(out);
  });
  return app;
}

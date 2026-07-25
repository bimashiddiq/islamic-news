import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db/client.js';
import { CATEGORIES, CATEGORY_META } from '../data/categories.js';
import { searchQuerySchema, validate } from '../middleware/validate.js';
import { searchLimiter } from '../middleware/security.js';
import { serializeStory } from './cities.js';
import { getDailySummary } from '../services/daily-summary.js';

export const categoriesRouter = Router();
export const statsRouter = Router();
export const searchRouter = Router();
export const healthRouter = Router();
export const summaryRouter = Router();

// GET /api/summary — daily digest of the Muslim world with citations
summaryRouter.get('/', async (_req, res, next) => {
  try {
    res.json(await getDailySummary());
  } catch (e) {
    next(e);
  }
});

// GET /api/categories — list + live counts
categoriesRouter.get('/', async (_req, res, next) => {
  try {
    const grouped = await prisma.story.groupBy({
      by: ['category'],
      _count: { _all: true },
    });
    const counts = new Map(grouped.map((g) => [g.category, g._count._all]));

    res.json({
      categories: CATEGORIES.map((slug) => ({
        slug,
        ...CATEGORY_META[slug],
        count: counts.get(slug) ?? 0,
      })),
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/stats — global stats
statsRouter.get('/', async (_req, res, next) => {
  try {
    const [cities, stories, sources, lastLog] = await Promise.all([
      prisma.city.count(),
      prisma.story.count(),
      prisma.source.count({ where: { active: true } }),
      prisma.fetchLog.findFirst({ orderBy: { startedAt: 'desc' } }),
    ]);

    res.json({
      cities,
      stories,
      sources,
      lastFetch: lastLog?.finishedAt?.toISOString() ?? null,
      live: true,
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/search?q= — full-text-ish search over title+summary
searchRouter.get('/', searchLimiter, validate(searchQuerySchema, 'query'), async (_req, res, next) => {
  try {
    const q = res.locals.query as import('zod').infer<typeof searchQuerySchema>;

    // Parameterized `contains` — Prisma escapes it; no raw SQL, no injection.
    const where: Prisma.StoryWhereInput = {
      OR: [
        { title: { contains: q.q } },
        { summary: { contains: q.q } },
      ],
    };

    const [total, stories] = await Promise.all([
      prisma.story.count({ where }),
      prisma.story.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
    ]);

    res.json({
      query: q.q,
      stories: stories.map(serializeStory),
      total,
      page: q.page,
      limit: q.limit,
      hasMore: q.page * q.limit < total,
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/health
healthRouter.get('/', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'up', time: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'down' });
  }
});

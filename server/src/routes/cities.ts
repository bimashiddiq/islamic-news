import { Router } from 'express';
import { prisma } from '../db/client.js';
import { cityIdSchema, storiesQuerySchema, validate } from '../middleware/validate.js';

export const citiesRouter = Router();

// GET /api/cities — all cities with story counts + top headlines
citiesRouter.get('/', async (_req, res, next) => {
  try {
    const cities = await prisma.city.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { stories: true } },
        stories: {
          orderBy: { publishedAt: 'desc' },
          take: 3,
          select: { title: true, category: true },
        },
      },
    });

    const payload = cities.map((c) => ({
      id: c.id,
      name: c.name,
      country: c.country,
      countryCode: c.countryCode,
      continent: c.continent,
      lat: c.lat,
      lng: c.lng,
      timezone: c.timezone,
      storyCount: c._count.stories,
      lastUpdated: c.lastUpdated.toISOString(),
      topHeadlines: c.stories.map((s) => s.title),
      categories: [...new Set(c.stories.map((s) => s.category))],
    }));

    res.json({ cities: payload, total: payload.length });
  } catch (e) {
    next(e);
  }
});

// GET /api/cities/:id — single city + recent stories
citiesRouter.get('/:id', validate(cityIdSchema, 'params'), async (_req, res, next) => {
  try {
    const { id } = res.locals.params as { id: string };
    const city = await prisma.city.findUnique({
      where: { id },
      include: { _count: { select: { stories: true } } },
    });
    if (!city) return res.status(404).json({ error: 'City not found' });

    const stories = await prisma.story.findMany({
      where: { cityId: id },
      orderBy: { publishedAt: 'desc' },
      take: 20,
    });

    res.json({
      city: {
        id: city.id,
        name: city.name,
        country: city.country,
        countryCode: city.countryCode,
        continent: city.continent,
        lat: city.lat,
        lng: city.lng,
        timezone: city.timezone,
        storyCount: city._count.stories,
        lastUpdated: city.lastUpdated.toISOString(),
      },
      stories: stories.map(serializeStory),
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/cities/:id/stories — paginated stories for a city
citiesRouter.get(
  '/:id/stories',
  validate(cityIdSchema, 'params'),
  validate(storiesQuerySchema, 'query'),
  async (_req, res, next) => {
    try {
      const { id } = res.locals.params as { id: string };
      const q = res.locals.query as import('zod').infer<typeof storiesQuerySchema>;

      const where = {
        cityId: id,
        ...(q.category ? { category: q.category } : {}),
        ...(q.language ? { language: q.language } : {}),
      };

      const [total, stories] = await Promise.all([
        prisma.story.count({ where }),
        prisma.story.findMany({
          where,
          orderBy: { publishedAt: q.sort === 'oldest' ? 'asc' : 'desc' },
          skip: (q.page - 1) * q.limit,
          take: q.limit,
        }),
      ]);

      res.json({
        stories: stories.map(serializeStory),
        total,
        page: q.page,
        limit: q.limit,
        hasMore: q.page * q.limit < total,
      });
    } catch (e) {
      next(e);
    }
  },
);

export function serializeStory(s: {
  id: string;
  cityId: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  sourceLogo: string | null;
  category: string;
  language: string;
  imageUrl: string | null;
  publishedAt: Date;
  fetchedAt: Date;
}) {
  return {
    id: s.id,
    cityId: s.cityId,
    title: s.title,
    summary: s.summary,
    url: s.url,
    source: s.source,
    sourceLogo: s.sourceLogo,
    category: s.category,
    language: s.language,
    imageUrl: s.imageUrl,
    publishedAt: s.publishedAt.toISOString(),
    fetchedAt: s.fetchedAt.toISOString(),
  };
}

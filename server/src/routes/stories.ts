import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db/client.js';
import { storiesQuerySchema, storyIdSchema, validate } from '../middleware/validate.js';
import { serializeStory } from './cities.js';

export const storiesRouter = Router();

// GET /api/stories — paginated, filterable
storiesRouter.get('/', validate(storiesQuerySchema, 'query'), async (_req, res, next) => {
  try {
    const q = res.locals.query as import('zod').infer<typeof storiesQuerySchema>;

    const where: Prisma.StoryWhereInput = {
      ...(q.category ? { category: q.category } : {}),
      ...(q.city ? { cityId: q.city } : {}),
      ...(q.language ? { language: q.language } : {}),
      ...(q.from || q.to
        ? {
            publishedAt: {
              ...(q.from ? { gte: q.from } : {}),
              ...(q.to ? { lte: q.to } : {}),
            },
          }
        : {}),
      ...(q.country || q.continent
        ? {
            city: {
              ...(q.country ? { country: q.country } : {}),
              ...(q.continent ? { continent: q.continent } : {}),
            },
          }
        : {}),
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
});

// GET /api/stories/:id
storiesRouter.get('/:id', validate(storyIdSchema, 'params'), async (_req, res, next) => {
  try {
    const { id } = res.locals.params as { id: string };
    const story = await prisma.story.findUnique({ where: { id } });
    if (!story) return res.status(404).json({ error: 'Story not found' });
    res.json({ story: serializeStory(story) });
  } catch (e) {
    next(e);
  }
});

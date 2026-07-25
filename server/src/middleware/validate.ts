import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { CATEGORIES } from '../data/categories.js';

// Reusable schemas. All query input is validated + coerced here so routes
// never touch raw untrusted strings.

const idParam = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/i, 'invalid id');

export const cityIdSchema = z.object({ id: idParam });
export const storyIdSchema = z.object({ id: z.string().min(1).max(64).regex(/^[a-z0-9]+$/i) });

export const storiesQuerySchema = z.object({
  category: z.enum(CATEGORIES).optional(),
  city: idParam.optional(),
  country: z.string().max(64).optional(),
  continent: z
    .enum(['Africa', 'Asia', 'Europe', 'Americas', 'Oceania'])
    .optional(),
  language: z.string().max(8).regex(/^[a-z]+$/i).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['newest', 'oldest']).default('newest'),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(120),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

type Source = 'query' | 'params';

export function validate<T extends z.ZodTypeAny>(schema: T, source: Source = 'query') {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        error: 'Invalid request',
        details: result.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
    }
    // Stash the parsed, typed value for the handler.
    (res.locals as Record<string, unknown>)[source] = result.data;
    next();
  };
}

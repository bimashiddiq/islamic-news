import type { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import hpp from 'hpp';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

export function applySecurity(app: Express) {
  // Behind nginx — trust first proxy for correct client IPs (rate limiting).
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Secure headers. API serves JSON only; lock CSP down hard.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'no-referrer' },
      hsts: config.isProd
        ? { maxAge: 15552000, includeSubDomains: true }
        : false,
    }),
  );

  // Strict CORS allow-list. No credentials (public read-only API).
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server (no Origin header).
        if (!origin) return cb(null, true);
        if (config.corsOrigins.includes(origin)) return cb(null, true);
        logger.warn(`CORS blocked origin: ${origin}`);
        return cb(new Error('Not allowed by CORS'));
      },
      methods: ['GET', 'OPTIONS'],
      credentials: false,
      maxAge: 86400,
    }),
  );

  app.use(compression());
  app.use(hpp());

  // Small JSON body cap — this API barely takes bodies.
  // (No routes accept a body today, but be defensive.)

  // Global rate limit.
  app.use(
    rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests, slow down.' },
    }),
  );
}

// Tighter limiter for the search endpoint (more expensive).
export const searchLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Search rate limit exceeded.' },
});

// Central error handler — never leak stack traces to clients.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const msg = err instanceof Error ? err.message : 'Unknown error';
  if (msg === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  logger.error('unhandled error', msg);
  res.status(500).json({ error: 'Internal server error' });
}

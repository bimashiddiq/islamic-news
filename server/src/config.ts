import 'dotenv/config';

function num(v: string | undefined, def: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 3080),

  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  fetchCron: process.env.FETCH_CRON ?? '*/15 * * * *',
  fetchOnBoot: (process.env.FETCH_ON_BOOT ?? 'true') === 'true',
  feedTimeoutMs: num(process.env.FEED_TIMEOUT_MS, 10_000),

  rateLimit: {
    windowMs: num(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: num(process.env.RATE_LIMIT_MAX, 300),
  },

  // Instagram Graph API connector (optional). Entirely gated on the token:
  // with no IG_GRAPH_TOKEN the connector is skipped and has zero effect.
  instagram: {
    token: process.env.IG_GRAPH_TOKEN ?? '',
    // The IG Business/Creator user id whose token is used for hashtag search.
    userId: process.env.IG_USER_ID ?? '',
    apiVersion: process.env.IG_API_VERSION ?? 'v21.0',
    // Max media pulled per hashtag per cycle (keep small — API quotas).
    maxPerHashtag: num(process.env.IG_MAX_PER_HASHTAG, 15),
    enabled:
      Boolean(process.env.IG_GRAPH_TOKEN) && Boolean(process.env.IG_USER_ID),
  },
} as const;

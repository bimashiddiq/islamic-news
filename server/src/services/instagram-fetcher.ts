import { createHash } from 'node:crypto';
import type { City } from '@prisma/client';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { clamp, safeUrl, stripHtml } from './sanitize.js';
import { detectCategory } from './category-matcher.js';
import { dedupHash } from './dedup.js';
import { isCategory, type Category } from '../data/categories.js';
import { isRelevant } from './relevance.js';
import igConfig from '../data/instagram.json' with { type: 'json' };

// A story candidate shaped identically to the RSS pipeline's output so the
// fetcher can merge/dedup/store them the same way.
export interface IgCandidate {
  id: string;
  cityId: string;
  sourceId: null;
  title: string;
  summary: string;
  url: string;
  source: string;
  category: Category;
  language: string;
  imageUrl: string | null;
  dedupHash: string;
  publishedAt: Date;
}

interface HashtagCfg {
  tag: string;
  cityId: string;
  category?: string;
}

interface IgMedia {
  id: string;
  caption?: string;
  permalink?: string;
  media_url?: string;
  timestamp?: string;
}

const GRAPH = 'https://graph.facebook.com';

async function graphGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${GRAPH}/${config.instagram.apiVersion}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('access_token', config.instagram.token);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.feedTimeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`IG ${res.status}: ${body.slice(0, 160)}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

// Resolve a hashtag string to its IG hashtag id (required before media query).
async function resolveHashtagId(tag: string): Promise<string | null> {
  const data = await graphGet<{ data?: { id: string }[] }>('ig_hashtag_search', {
    user_id: config.instagram.userId,
    q: tag,
  });
  return data.data?.[0]?.id ?? null;
}

async function fetchTag(cfg: HashtagCfg, cities: City[]): Promise<IgCandidate[]> {
  const city = cities.find((c) => c.id === cfg.cityId);
  if (!city) {
    logger.warn(`IG hashtag #${cfg.tag} references unknown city ${cfg.cityId}`);
    return [];
  }

  const hashtagId = await resolveHashtagId(cfg.tag);
  if (!hashtagId) return [];

  const media = await graphGet<{ data?: IgMedia[] }>(`${hashtagId}/recent_media`, {
    user_id: config.instagram.userId,
    fields: 'id,caption,permalink,media_url,timestamp',
    limit: String(config.instagram.maxPerHashtag),
  });

  const out: IgCandidate[] = [];
  const now = Date.now();
  const fallbackCat: Category =
    cfg.category && isCategory(cfg.category) ? cfg.category : 'humanitarian';

  for (const m of media.data ?? []) {
    const link = safeUrl(m.permalink);
    if (!link) continue;

    const caption = stripHtml(m.caption ?? '');
    if (!caption) continue;

    const title = clamp(caption.split('\n')[0] || caption, 200);
    const summary = clamp(caption, 500);

    const pub = m.timestamp ? new Date(m.timestamp) : new Date();
    if (Number.isNaN(pub.getTime())) continue;
    // Keep last 48h, matching RSS retention.
    if (now - pub.getTime() > 48 * 60 * 60 * 1000) continue;

    // Reuse the relevance gate. Instagram is treated like a general source:
    // caption must actually mention the Muslim-world/topic keywords.
    const pseudoSource = {
      id: `ig-${cfg.tag}`,
      cityId: cfg.cityId,
    } as unknown as import('@prisma/client').Source;
    if (!isRelevant(title, summary, pseudoSource)) continue;

    const category = detectCategory(title, summary, fallbackCat);

    out.push({
      id: createHash('sha1').update(`ig:${m.id}`).digest('hex').slice(0, 24),
      cityId: cfg.cityId,
      sourceId: null,
      title,
      summary,
      url: link,
      source: `Instagram · #${cfg.tag}`,
      category,
      language: 'en',
      imageUrl: safeUrl(m.media_url),
      dedupHash: dedupHash(title, link),
      publishedAt: pub,
    });
  }

  return out;
}

// Public entry: returns [] instantly if the connector isn't configured.
export async function fetchInstagram(cities: City[]): Promise<IgCandidate[]> {
  if (!config.instagram.enabled) return [];

  const tags = (igConfig.hashtags ?? []) as HashtagCfg[];
  if (tags.length === 0) return [];

  logger.info(`IG connector — ${tags.length} hashtags`);

  const results = await Promise.allSettled(tags.map((t) => fetchTag(t, cities)));
  let all: IgCandidate[] = [];
  let ok = 0;
  let failed = 0;
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      ok++;
      all = all.concat(r.value);
    } else {
      failed++;
      logger.warn(`IG hashtag #${tags[i]?.tag} failed`, String(r.reason).slice(0, 160));
    }
  });

  logger.info(`IG connector done — tags ok:${ok} failed:${failed} media:${all.length}`);
  return all;
}

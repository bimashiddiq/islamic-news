import Parser from 'rss-parser';
import { createHash } from 'node:crypto';
import type { City } from '@prisma/client';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { clamp, safeUrl, stripHtml } from './sanitize.js';
import { detectCategory } from './category-matcher.js';
import { dedupHash } from './dedup.js';
import { isCategory, type Category } from '../data/categories.js';
import { isRelevant } from './relevance.js';
import { matchCity } from './city-matcher.js';
import ytConfig from '../data/youtube.json' with { type: 'json' };

// Story candidate matching the RSS pipeline shape.
export interface YtCandidate {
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

interface ChannelCfg {
  channelId: string;
  name: string;
  cityId: string;
  category?: string;
  language?: string;
  // Dedicated Islamic channel — bypass the relevance keyword gate.
  islamic?: boolean;
}

// Longform lectures/khutbahs aren't posted daily — keep a wide window so a
// channel's recent catalogue shows, not just the last 2 days. The channel RSS
// exposes ~15 most-recent uploads, which we take in full.
const MAX_AGE_MS = 45 * 24 * 60 * 60 * 1000; // 45 days
const MAX_PER_CHANNEL = 15;

// YouTube's channel RSS uses media/yt namespaces; capture what we need.
const parser: Parser<unknown, { 'media:group'?: unknown }> = new Parser({
  timeout: config.feedTimeoutMs,
  headers: { 'User-Agent': 'MuslimWorldGlobe/1.0 (+news aggregator)' },
  customFields: {
    item: [
      ['media:group', 'mediaGroup'],
      ['yt:videoId', 'videoId'],
    ],
  },
});

function thumbFromVideoId(id: string | undefined): string | null {
  if (!id) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

async function fetchChannel(cfg: ChannelCfg, cities: City[]): Promise<YtCandidate[]> {
  const city = cities.find((c) => c.id === cfg.cityId);
  if (!city) {
    logger.warn(`YouTube channel ${cfg.name} references unknown city ${cfg.cityId}`);
    return [];
  }

  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(cfg.channelId)}`;
  const feed = await parser.parseURL(url);

  const out: YtCandidate[] = [];
  const now = Date.now();
  const lang = cfg.language ?? 'en';
  const fallbackCat: Category =
    cfg.category && isCategory(cfg.category) ? cfg.category : 'politics';

  for (const item of (feed.items ?? []).slice(0, MAX_PER_CHANNEL)) {
    const link = safeUrl(item.link);
    if (!link) continue;

    const title = clamp(stripHtml(item.title), 200);
    if (!title) continue;

    const videoId =
      (item as { videoId?: string }).videoId ??
      (() => {
        try {
          return new URL(link).searchParams.get('v') ?? undefined;
        } catch {
          return undefined;
        }
      })();

    // Description sits under media:group > media:description.
    const mg = (item as { mediaGroup?: { 'media:description'?: unknown } }).mediaGroup;
    const rawDesc = Array.isArray(mg?.['media:description'])
      ? String(mg?.['media:description']?.[0] ?? '')
      : String(mg?.['media:description'] ?? '');
    const summary = clamp(stripHtml(rawDesc || item.contentSnippet || ''), 500);

    const pub = item.isoDate ? new Date(item.isoDate) : new Date();
    if (Number.isNaN(pub.getTime()) || now - pub.getTime() > MAX_AGE_MS) continue;

    // Relevance gate. Dedicated Islamic channels pass everything; other
    // channels are gated like a general source (caption must be on-topic).
    if (!cfg.islamic) {
      const pseudoSource = {
        id: `yt-${cfg.channelId}`,
        cityId: cfg.cityId,
      } as unknown as import('@prisma/client').Source;
      if (!isRelevant(title, summary, pseudoSource)) continue;
    }

    // All videos live in the dedicated "youtube" category so they can be
    // filtered as a group. (fallbackCat retained for potential future use.)
    void fallbackCat;
    const category: Category = 'youtube';

    // Map by content: if the title/description names a city or country, anchor
    // the video there; otherwise fall back to the creator's home base (cityId).
    const pseudoSource = {
      id: `yt-${cfg.channelId}`,
      cityId: cfg.cityId,
    } as unknown as import('@prisma/client').Source;
    const cityId = matchCity(title, summary, pseudoSource, cities);

    out.push({
      id: createHash('sha1').update(`yt:${videoId ?? link}`).digest('hex').slice(0, 24),
      cityId,
      sourceId: null,
      title,
      summary,
      url: link,
      source: `YouTube · ${cfg.name}`,
      category,
      language: lang,
      imageUrl: thumbFromVideoId(videoId),
      dedupHash: dedupHash(title, link),
      publishedAt: pub,
    });
  }

  return out;
}

// Public entry. Free RSS — always runs, but only for configured channels.
export async function fetchYouTube(cities: City[]): Promise<YtCandidate[]> {
  const channels = (ytConfig.channels ?? []) as ChannelCfg[];
  if (channels.length === 0) return [];

  logger.info(`YouTube connector — ${channels.length} channels`);

  const results = await Promise.allSettled(channels.map((c) => fetchChannel(c, cities)));
  let all: YtCandidate[] = [];
  let ok = 0;
  let failed = 0;
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      ok++;
      all = all.concat(r.value);
    } else {
      failed++;
      logger.warn(`YouTube channel ${channels[i]?.name} failed`, String(r.reason).slice(0, 160));
    }
  });

  logger.info(`YouTube connector done — channels ok:${ok} failed:${failed} videos:${all.length}`);
  return all;
}

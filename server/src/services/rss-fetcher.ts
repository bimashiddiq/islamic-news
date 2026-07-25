import Parser from 'rss-parser';
import { createHash } from 'node:crypto';
import type { City, Source } from '@prisma/client';
import { prisma } from '../db/client.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { clamp, safeUrl, stripHtml } from './sanitize.js';
import { detectCategory } from './category-matcher.js';
import { matchCity } from './city-matcher.js';
import { dedupHash, similarity } from './dedup.js';
import { isCategory, type Category } from '../data/categories.js';
import { isRelevant } from './relevance.js';
import { toEnglish } from './translate.js';
import { fetchInstagram } from './instagram-fetcher.js';
import { fetchYouTube } from './youtube-fetcher.js';

const parser = new Parser({
  timeout: config.feedTimeoutMs,
  headers: {
    'User-Agent':
      'MuslimWorldGlobe/1.0 (+https://muslimworld.bimasketch.com; news aggregator)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
  },
});

const MAX_AGE_MS = 48 * 60 * 60 * 1000; // keep last 48h
const MAX_ITEMS_PER_FEED = 40;

interface Candidate {
  id: string;
  cityId: string;
  sourceId: string | null;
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

async function fetchOne(
  source: Source,
  cities: City[],
): Promise<Candidate[]> {
  const feed = await parser.parseURL(source.url);
  const now = Date.now();
  const out: Candidate[] = [];

  const items = (feed.items ?? []).slice(0, MAX_ITEMS_PER_FEED);
  for (const item of items) {
    const rawTitle = stripHtml(item.title);
    if (!rawTitle) continue;

    const link = safeUrl(item.link);
    if (!link) continue;

    // Published date; skip anything too old or with no date (treat as now).
    const pub = item.isoDate
      ? new Date(item.isoDate)
      : item.pubDate
        ? new Date(item.pubDate)
        : new Date();
    if (Number.isNaN(pub.getTime())) continue;
    if (now - pub.getTime() > MAX_AGE_MS) continue;

    let title = clamp(rawTitle, 300);
    let summary = clamp(
      stripHtml(item.contentSnippet ?? item.content ?? item.summary ?? ''),
      500,
    );

    // Translate non-English feeds to English (best-effort, fails open).
    if (source.language && source.language.toLowerCase() !== 'en') {
      const t = await toEnglish({ title, summary, language: source.language });
      title = clamp(t.title, 300);
      summary = clamp(t.summary, 500);
    }

    // Relevance gate: dedicated Muslim outlets + Muslim-majority hubs pass;
    // general/Western feeds must mention Islam / the Muslim world.
    if (!isRelevant(title, summary, source)) continue;

    // Category: keyword detection, fall back to source's first configured cat.
    const sourceCats = safeParseCats(source.categories);
    const fallback: Category = sourceCats[0] ?? 'politics';
    const category = detectCategory(title, summary, fallback);

    const cityId = matchCity(title, summary, source, cities);

    const imageUrl =
      safeUrl(item.enclosure?.url) ??
      safeUrl((item as { ['media:content']?: { $?: { url?: string } } })['media:content']?.$?.url) ??
      null;

    out.push({
      id: createHash('sha1').update(link).digest('hex').slice(0, 24),
      cityId,
      sourceId: source.id,
      title,
      summary,
      url: link,
      source: source.name,
      category,
      // Content is English after translation; tag as such for language filters.
      language: 'en',
      imageUrl,
      dedupHash: dedupHash(title, link),
      publishedAt: pub,
    });
  }

  return out;
}

function safeParseCats(json: string): Category[] {
  try {
    const arr = JSON.parse(json);
    if (Array.isArray(arr)) return arr.filter((x): x is Category => isCategory(String(x)));
  } catch {
    /* ignore */
  }
  return [];
}

// Reject near-duplicates within the same batch (Jaccard > 0.8, same city).
function dedupeBatch(cands: Candidate[]): Candidate[] {
  const kept: Candidate[] = [];
  for (const c of cands) {
    const dup = kept.find(
      (k) => k.cityId === c.cityId && similarity(k.title, c.title) > 0.8,
    );
    if (!dup) kept.push(c);
  }
  return kept;
}

export async function runFetchCycle(): Promise<{
  new: number;
  seen: number;
  ok: number;
  failed: number;
}> {
  const log = await prisma.fetchLog.create({ data: {} });
  const cities = await prisma.city.findMany();
  const sources = await prisma.source.findMany({ where: { active: true } });

  logger.info(`RSS cycle start — ${sources.length} sources`);

  const results = await Promise.allSettled(
    sources.map((s) => fetchOne(s, cities)),
  );

  let ok = 0;
  let failed = 0;
  let all: Candidate[] = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      ok++;
      all = all.concat(r.value);
    } else {
      failed++;
      logger.warn(`feed failed: ${sources[i]?.name}`, String(r.reason).slice(0, 160));
    }
  });

  // Instagram connector (no-op unless IG_GRAPH_TOKEN + IG_USER_ID are set).
  try {
    const igCandidates = await fetchInstagram(cities);
    if (igCandidates.length > 0) all = all.concat(igCandidates);
  } catch (e) {
    logger.warn('instagram connector failed', String(e).slice(0, 160));
  }

  // YouTube connector (free channel RSS — runs for configured channels).
  try {
    const ytCandidates = await fetchYouTube(cities);
    if (ytCandidates.length > 0) all = all.concat(ytCandidates);
  } catch (e) {
    logger.warn('youtube connector failed', String(e).slice(0, 160));
  }

  const deduped = dedupeBatch(all);

  let created = 0;
  let seen = 0;
  const touchedCities = new Set<string>();

  for (const c of deduped) {
    try {
      await prisma.story.create({
        data: {
          id: c.id,
          cityId: c.cityId,
          sourceId: c.sourceId,
          title: c.title,
          summary: c.summary,
          url: c.url,
          source: c.source,
          category: c.category,
          language: c.language,
          imageUrl: c.imageUrl,
          dedupHash: c.dedupHash,
          publishedAt: c.publishedAt,
        },
      });
      created++;
      touchedCities.add(c.cityId);
    } catch {
      // Unique constraint (dedupHash or id) -> already have it.
      seen++;
    }
  }

  // Bump lastUpdated for cities that got new stories.
  if (touchedCities.size > 0) {
    await prisma.city.updateMany({
      where: { id: { in: [...touchedCities] } },
      data: { lastUpdated: new Date() },
    });
  }

  await prisma.fetchLog.update({
    where: { id: log.id },
    data: {
      finishedAt: new Date(),
      sourcesTotal: sources.length,
      sourcesOk: ok,
      sourcesFailed: failed,
      storiesNew: created,
      storiesSeen: seen,
    },
  });

  logger.info(
    `RSS cycle done — new:${created} seen:${seen} ok:${ok} failed:${failed}`,
  );

  // Prune old news (~7 days). YouTube videos are exempt — longform lectures
  // stay valuable far longer, so they keep a 60-day retention instead.
  const newsCutoff = new Date(Date.now() - MAX_AGE_MS * 3.5); // ~7 days
  const videoCutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000); // 60 days
  await prisma.story.deleteMany({
    where: {
      OR: [
        { source: { startsWith: 'YouTube' }, publishedAt: { lt: videoCutoff } },
        { NOT: { source: { startsWith: 'YouTube' } }, publishedAt: { lt: newsCutoff } },
      ],
    },
  });

  return { new: created, seen, ok, failed };
}

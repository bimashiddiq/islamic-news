import { prisma } from '../db/client.js';
import { CATEGORY_META, type Category } from '../data/categories.js';

export interface SummaryItem {
  headline: string;
  category: Category;
  city: string;
  country: string;
  source: string;
  url: string;
  publishedAt: string;
}

export interface DailySummary {
  date: string; // ISO date (day granularity)
  generatedAt: string;
  storyCount: number;
  cityCount: number;
  intro: string;
  themes: {
    category: Category;
    label: string;
    icon: string;
    count: number;
    lead: string; // one-line takeaway
    items: SummaryItem[]; // cited stories
  }[];
}

// 30-minute in-memory cache keyed by UTC day.
let cache: { key: string; value: DailySummary } | null = null;
let cacheAt = 0;
const TTL_MS = 30 * 60 * 1000;

function dayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export async function getDailySummary(): Promise<DailySummary> {
  const key = dayKey();
  const now = Date.now();
  if (cache && cache.key === key && now - cacheAt < TTL_MS) return cache.value;

  const since = new Date(now - 24 * 60 * 60 * 1000);

  const stories = await prisma.story.findMany({
    where: { publishedAt: { gte: since } },
    orderBy: { publishedAt: 'desc' },
    include: { city: { select: { name: true, country: true } } },
    take: 600,
  });

  const cityIds = new Set(stories.map((s) => s.cityId));

  // Group by category, keep the freshest, most source-diverse few per theme.
  const byCat = new Map<string, typeof stories>();
  for (const s of stories) {
    const arr = byCat.get(s.category) ?? [];
    arr.push(s);
    byCat.set(s.category, arr);
  }

  // Order themes by volume so the busiest topics lead.
  const ordered = [...byCat.entries()].sort((a, b) => b[1].length - a[1].length);

  const themes = ordered.map(([cat, arr]) => {
    const category = cat as Category;
    const meta = CATEGORY_META[category] ?? {
      label: category,
      icon: '•',
      description: '',
    };

    // Pick up to 4 items, preferring distinct sources for citation diversity.
    const seenSources = new Set<string>();
    const items: SummaryItem[] = [];
    for (const s of arr) {
      if (items.length >= 4) break;
      if (seenSources.has(s.source) && items.length >= 2) continue;
      seenSources.add(s.source);
      items.push({
        headline: s.title,
        category,
        city: s.city?.name ?? '',
        country: s.city?.country ?? '',
        source: s.source,
        url: s.url,
        publishedAt: s.publishedAt.toISOString(),
      });
    }

    const topCities = [...new Set(arr.map((s) => s.city?.name).filter(Boolean))].slice(0, 3);
    const lead =
      `${arr.length} ${meta.label.toLowerCase()} ${arr.length === 1 ? 'story' : 'stories'}` +
      (topCities.length ? ` — notably from ${topCities.join(', ')}.` : '.');

    return {
      category,
      label: meta.label,
      icon: meta.icon,
      count: arr.length,
      lead,
      items,
    };
  });

  const intro =
    stories.length === 0
      ? 'No fresh stories in the last 24 hours. The next fetch cycle will refresh this digest.'
      : `${stories.length} stories from ${cityIds.size} cities across the Muslim world in the last 24 hours.`;

  const value: DailySummary = {
    date: key,
    generatedAt: new Date().toISOString(),
    storyCount: stories.length,
    cityCount: cityIds.size,
    intro,
    themes,
  };

  cache = { key, value };
  cacheAt = now;
  return value;
}

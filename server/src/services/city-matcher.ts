import type { City, Source } from '@prisma/client';

// Extra aliases so common phrasings resolve to a city node.
const CITY_ALIASES: Record<string, string> = {
  istanbul: 'istanbul',
  constantinople: 'istanbul',
  'kuala lumpur': 'kuala-lumpur',
  'new delhi': 'new-delhi',
  delhi: 'new-delhi',
  bombay: 'mumbai',
  'washington dc': 'washington-dc',
  'washington d.c.': 'washington-dc',
  washington: 'washington-dc',
  'nyc': 'new-york',
  'new york city': 'new-york',
  makkah: 'riyadh',
  mecca: 'riyadh',
  medina: 'riyadh',
  jeddah: 'riyadh',
  'tel aviv': 'ramallah',
  jerusalem: 'ramallah',
  gaza: 'ramallah',
  'west bank': 'ramallah',
};

// Country → representative city node. When a title names a country but no
// specific city, we anchor the story to that country's hub on the globe.
function buildCountryIndex(cities: City[]): Map<string, string> {
  const idx = new Map<string, string>();
  // Prefer capitals/first-seen; cities.json lists capitals first per country.
  for (const c of cities) {
    const key = c.country.toLowerCase();
    if (!idx.has(key)) idx.set(key, c.id);
  }
  // A few common country adjectives / short forms.
  const extra: Record<string, string> = {
    turkish: 'istanbul',
    turkey: 'istanbul',
    'türkiye': 'istanbul',
    palestinian: 'ramallah',
    palestine: 'ramallah',
    emirati: 'dubai',
    uae: 'dubai',
    'u.a.e.': 'dubai',
    saudi: 'riyadh',
    'saudi arabia': 'riyadh',
    egyptian: 'cairo',
    pakistani: 'islamabad',
    indonesian: 'jakarta',
    malaysian: 'kuala-lumpur',
    british: 'london',
    american: 'washington-dc',
    'united states': 'washington-dc',
    'u.s.': 'washington-dc',
    usa: 'washington-dc',
  };
  for (const [k, v] of Object.entries(extra)) {
    if (cities.some((c) => c.id === v)) idx.set(k, v);
  }
  return idx;
}

let countryIndexCache: { size: number; idx: Map<string, string> } | null = null;

function wordHit(haystack: string, needle: string): boolean {
  if (needle.length < 4) return false;
  return new RegExp(`\\b${escapeRe(needle)}\\b`).test(haystack);
}

// Match an article to a city, scanning title first then description.
//  P1: title/description mentions a known city (or alias) -> that city
//  P2: title/description mentions a country -> that country's hub city
//  P3: fall back to the source's own city
export function matchCity(
  title: string,
  description: string,
  source: Source,
  cities: City[],
): string {
  const t = title.toLowerCase();
  const d = (description ?? '').toLowerCase();

  // --- P1: explicit city (title has priority over description) ---
  for (const hay of [t, d]) {
    // Direct city-name match.
    for (const c of cities) {
      if (wordHit(hay, c.name.toLowerCase())) return c.id;
    }
    // Alias match.
    for (const [alias, cityId] of Object.entries(CITY_ALIASES)) {
      if (wordHit(hay, alias) && cities.some((c) => c.id === cityId)) return cityId;
    }
  }

  // --- P2: country match -> country hub ---
  if (!countryIndexCache || countryIndexCache.size !== cities.length) {
    countryIndexCache = { size: cities.length, idx: buildCountryIndex(cities) };
  }
  const countryIdx = countryIndexCache.idx;
  for (const hay of [t, d]) {
    for (const [country, cityId] of countryIdx) {
      if (wordHit(hay, country)) return cityId;
    }
  }

  // --- P3: fall back to the source's configured city ---
  return source.cityId;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

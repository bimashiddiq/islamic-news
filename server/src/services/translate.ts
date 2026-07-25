import { logger } from '../utils/logger.js';

// Best-effort translation to English via the free MyMemory API.
// No key required. Rate-limited by the provider; we keep calls minimal
// (only non-English feeds, short strings) and fail open (return original).

const ENDPOINT = 'https://api.mymemory.translated.net/get';
const MAX_LEN = 480; // MyMemory rejects very long q; titles/summaries are short

// Simple in-memory cache so repeated runs don't re-translate the same text.
const cache = new Map<string, string>();
const MAX_CACHE = 5000;

async function translateOne(text: string, from: string): Promise<string> {
  const trimmed = text.slice(0, MAX_LEN);
  if (!trimmed) return text;

  const key = `${from}:${trimmed}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const url = new URL(ENDPOINT);
  url.searchParams.set('q', trimmed);
  url.searchParams.set('langpair', `${from}|en`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'MuslimWorldGlobe/1.0 (news translator)' },
    });
    if (!res.ok) return text;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const out = data.responseData?.translatedText;
    if (!out || data.responseStatus !== 200) return text;

    // MyMemory sometimes returns the quota-exceeded notice as the text.
    if (/mymemory warning|quota/i.test(out)) return text;

    if (cache.size >= MAX_CACHE) cache.clear();
    cache.set(key, out);
    return out;
  } catch {
    return text; // fail open
  } finally {
    clearTimeout(timer);
  }
}

export interface Translatable {
  title: string;
  summary: string;
  language: string;
}

// Translate a story's title + summary to English if needed.
// Returns English text and marks originalLanguage.
export async function toEnglish(
  input: Translatable,
): Promise<{ title: string; summary: string }> {
  const lang = input.language?.toLowerCase();
  if (!lang || lang === 'en') return { title: input.title, summary: input.summary };

  try {
    const [title, summary] = await Promise.all([
      translateOne(input.title, lang),
      input.summary ? translateOne(input.summary, lang) : Promise.resolve(''),
    ]);
    return { title, summary };
  } catch (e) {
    logger.warn(`translate failed (${lang})`, String(e).slice(0, 120));
    return { title: input.title, summary: input.summary };
  }
}

import { createHash } from 'node:crypto';

// Normalize a title for similarity comparison / hashing.
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Stable dedup hash: normalized title + host of link.
export function dedupHash(title: string, url: string): string {
  let host = '';
  try {
    host = new URL(url).host.replace(/^www\./, '');
  } catch {
    host = '';
  }
  const key = `${normalizeTitle(title)}::${host}`;
  return createHash('sha1').update(key).digest('hex');
}

// Jaccard token similarity, used for near-duplicate rejection within a batch.
export function similarity(a: string, b: string): number {
  const ta = new Set(normalizeTitle(a).split(' ').filter(Boolean));
  const tb = new Set(normalizeTitle(b).split(' ').filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return inter / union;
}

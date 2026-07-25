import { CATEGORY_KEYWORDS, type Category } from '../data/categories.js';

// Score each category by keyword hits in title (weighted) + summary.
export function detectCategory(
  title: string,
  summary: string,
  fallback: Category = 'politics',
): Category {
  const t = title.toLowerCase();
  const s = summary.toLowerCase();

  let best: Category = fallback;
  let bestScore = 0;

  for (const cat of Object.keys(CATEGORY_KEYWORDS) as Category[]) {
    let score = 0;
    for (const kw of CATEGORY_KEYWORDS[cat]) {
      if (t.includes(kw)) score += 2;
      if (s.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }

  return bestScore > 0 ? best : fallback;
}

import type { Category } from '../types';

// Neo Kinpaku category ramp — hex form.
// NOTE: three.js Color cannot parse oklch(); the globe (points/rings/atmosphere)
// needs hex/rgb. These are the hex equivalents of the kinpaku-tuned OKLCH ramp.
export const CATEGORY_COLORS: Record<Category, string> = {
  islam: '#d6ad53', // kinpaku gold — the brand accent
  youtube: '#ff3b30', // YouTube red
  politics: '#d93b36',
  humanitarian: '#d99a30',
  culture: '#a56cd6',
  economy: '#2fbf6b',
  technology: '#4a93d6',
  education: '#37b3c2',
  climate: '#2eb862',
};

export const CATEGORY_ICONS: Record<Category, string> = {
  islam: '☪',
  youtube: '▶',
  politics: '🏛',
  humanitarian: '🤲',
  culture: '🕌',
  economy: '💰',
  technology: '💡',
  education: '📚',
  climate: '🌿',
};

export const DEFAULT_GLOW = '#d6ad53'; // kinpaku gold (hex — three.js safe)

export function categoryColor(cat?: Category): string {
  return cat ? CATEGORY_COLORS[cat] : DEFAULT_GLOW;
}

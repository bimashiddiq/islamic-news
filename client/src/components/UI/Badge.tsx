import type { Category } from '../../types';
import { CATEGORY_COLORS } from '../../utils/colors';

// Slim tag, no dot — kit style. Color carries meaning, container stays quiet.
export function Badge({ category }: { category: Category }) {
  const color = CATEGORY_COLORS[category];
  return (
    <span
      className="eyebrow inline-flex items-center gap-1 rounded-xs px-1.5 py-[3px] leading-none"
      style={{
        color,
        borderLeft: `2px solid ${color}`,
        background: 'oklch(15% 0.008 95)',
      }}
    >
      {category}
    </span>
  );
}

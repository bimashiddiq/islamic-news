import type { NewsStory } from '../../types';
import { Badge } from '../UI/Badge';
import { relativeTime } from '../../utils/time';
import { CATEGORY_COLORS } from '../../utils/colors';

export function StoryCard({ story }: { story: NewsStory }) {
  const accent = CATEGORY_COLORS[story.category];
  return (
    <article
      className="group animate-fade-up border-b border-hairline pb-4 transition-colors"
      style={{ paddingLeft: 14, borderLeft: `1px solid ${accent}33` }}
    >
      <div className="mb-1.5 flex items-center gap-2">
        <Badge category={story.category} />
        <span className="eyebrow text-mute-deep">{relativeTime(story.publishedAt)}</span>
      </div>

      <h3
        className="mb-1 text-champagne transition-colors group-hover:text-kinpaku-pale"
        style={{ fontSize: '1.06rem', fontWeight: 500, lineHeight: 1.32 }}
      >
        {story.title}
      </h3>

      {story.summary && (
        <p className="clamp-3 mb-2.5 text-warm" style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'oklch(72% 0 0)' }}>
          {story.summary}
        </p>
      )}

      <div className="flex items-center justify-between">
        <span className="eyebrow text-mute-deep">{story.source}</span>
        <a
          href={story.url}
          target="_blank"
          rel="noopener noreferrer"
          className="eyebrow text-kinpaku transition-colors hover:text-kinpaku-pale"
        >
          Read full →
        </a>
      </div>
    </article>
  );
}

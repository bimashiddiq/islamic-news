import { useEffect, useRef, useState, useCallback } from 'react';
import type { NewsStory } from '../../types';
import { api } from '../../api/client';
import { StoryCard } from './StoryCard';
import { useStore } from '../../store/useStore';

export function CardPanel({ cityId }: { cityId: string }) {
  const city = useStore((s) => s.cities.find((c) => c.id === cityId));
  const close = useStore((s) => s.selectCity);

  const [stories, setStories] = useState<NewsStory[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.cityStories(cityId, p);
        setStories((prev) => (p === 1 ? res.stories : [...prev, ...res.stories]));
        setHasMore(res.hasMore);
        setPage(res.page);
      } catch {
        setError('Could not load stories. Try again.');
      } finally {
        setLoading(false);
      }
    },
    [cityId],
  );

  // Reset + load on city change.
  useEffect(() => {
    setStories([]);
    setPage(1);
    void load(1);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [cityId, load]);

  // Esc to close.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`News from ${city?.name ?? cityId}`}
    >
      {/* Backdrop — click to close */}
      <div
        className="animate-fade-up absolute inset-0 bg-lacquer-deep/70 backdrop-blur-sm"
        style={{ animationDuration: '0.25s' }}
        onClick={() => close(null)}
      />

      {/* Centered card */}
      <section
        className="animate-tip-scale relative z-10 flex max-h-full w-full flex-col overflow-hidden border border-hairline-gold bg-lacquer shadow-setback md:max-h-[85vh] md:w-[560px] md:rounded-sm"
      >
      <header className="relative px-6 pb-4 pt-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="eyebrow mb-1.5 text-kinpaku">◈ {city?.country}</div>
            <h2
              className="font-display text-champagne"
              style={{ fontWeight: 300, fontSize: '2rem', lineHeight: 1.05 }}
            >
              {city?.name}
            </h2>
            <p className="eyebrow mt-2 text-faint">
              {city?.storyCount ?? 0} stories
            </p>
          </div>
          <button
            onClick={() => close(null)}
            className="flex h-8 w-8 items-center justify-center rounded-xs border border-hairline text-muted transition-colors hover:border-vermilion hover:text-vermilion"
            aria-label="Close panel"
          >
            ✕
          </button>
        </div>
        <div className="seam mt-5" />
      </header>

      <div ref={scrollRef} className="mw-scroll flex-1 space-y-4 overflow-y-auto px-6 pb-8">
        {stories.map((s) => (
          <StoryCard key={s.id} story={s} />
        ))}

        {error && <p className="eyebrow py-6 text-center text-vermilion">{error}</p>}

        {loading && (
          <p className="eyebrow py-6 text-center text-faint">Loading stories…</p>
        )}

        {!loading && !error && stories.length === 0 && (
          <div className="py-12 text-center">
            <div className="mb-2 text-2xl opacity-40">◇</div>
            <p className="eyebrow text-faint">No stories yet. Check back soon.</p>
          </div>
        )}

        {hasMore && !loading && (
          <button
            onClick={() => load(page + 1)}
            className="eyebrow w-full rounded-xs border border-hairline bg-lacquer-deep py-3 text-kinpaku transition-colors hover:border-hairline-gold hover:bg-graphite"
          >
            Load more stories
          </button>
        )}
      </div>
      </section>
    </div>
  );
}

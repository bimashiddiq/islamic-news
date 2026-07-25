import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import type { DailySummary as Summary } from '../../types';
import { CATEGORY_COLORS } from '../../utils/colors';
import { relativeTime } from '../../utils/time';

export function DailySummary() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lazy-load on first open.
  useEffect(() => {
    if (!open || data) return;
    setLoading(true);
    setError(null);
    api
      .summary()
      .then(setData)
      .catch(() => setError('Could not load the daily digest.'))
      .finally(() => setLoading(false));
  }, [open, data]);

  // Esc to close.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      {/* Trigger — top-right desktop, centered mobile (positioned by parent) */}
      <button
        onClick={() => setOpen(true)}
        className="eyebrow pointer-events-auto flex items-center gap-2 rounded-sm border border-hairline bg-lacquer-deep/90 px-4 py-2.5 text-champagne transition-colors hover:border-hairline-gold"
      >
        <span className="text-kinpaku">✧</span>
        Daily Digest
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Daily digest of the Muslim world"
        >
          <div
            className="animate-fade-up absolute inset-0 bg-lacquer-deep/70 backdrop-blur-sm"
            style={{ animationDuration: '0.25s' }}
            onClick={() => setOpen(false)}
          />

          <section className="animate-tip-scale relative z-10 flex max-h-full w-full flex-col overflow-hidden border border-hairline-gold bg-lacquer shadow-setback md:max-h-[85vh] md:w-[600px] md:rounded-sm">
            <header className="px-6 pb-4 pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="eyebrow mb-1.5 text-kinpaku">✧ Daily Digest</div>
                  <h2
                    className="font-display text-champagne"
                    style={{ fontWeight: 300, fontSize: '2rem', lineHeight: 1.05 }}
                  >
                    The Muslim World Today
                  </h2>
                  {data && (
                    <p className="eyebrow mt-2 text-faint">
                      {data.date} · updated {relativeTime(data.generatedAt)}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xs border border-hairline text-muted transition-colors hover:border-vermilion hover:text-vermilion"
                  aria-label="Close digest"
                >
                  ✕
                </button>
              </div>
              <div className="seam mt-5" />
            </header>

            <div className="mw-scroll flex-1 space-y-6 overflow-y-auto px-6 pb-8">
              {loading && (
                <p className="eyebrow py-8 text-center text-faint">Compiling the digest…</p>
              )}
              {error && <p className="eyebrow py-8 text-center text-vermilion">{error}</p>}

              {data && (
                <>
                  <p className="text-warm" style={{ fontSize: '1rem', lineHeight: 1.7 }}>
                    {data.intro}
                  </p>

                  {data.themes.map((theme) => (
                    <div key={theme.category}>
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ background: CATEGORY_COLORS[theme.category] }}
                        />
                        <h3 className="text-[15px] font-medium text-champagne">
                          {theme.icon} {theme.label}
                        </h3>
                        <span className="eyebrow text-mute-deep">{theme.count}</span>
                      </div>
                      <p className="mb-2.5 text-sm text-muted" style={{ lineHeight: 1.5 }}>
                        {theme.lead}
                      </p>

                      <ul className="space-y-2">
                        {theme.items.map((item, i) => (
                          <li
                            key={i}
                            className="border-l pl-3"
                            style={{ borderColor: `${CATEGORY_COLORS[theme.category]}55` }}
                          >
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-warm transition-colors hover:text-kinpaku-pale"
                            >
                              {item.headline}
                            </a>
                            <div className="eyebrow mt-1 text-mute-deep">
                              {item.city ? `${item.city} · ` : ''}
                              {item.source} · {relativeTime(item.publishedAt)}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  <p className="eyebrow border-t border-hairline pt-4 text-center text-mute-deep">
                    {data.storyCount} stories · {data.cityCount} cities · cited from live sources
                  </p>
                </>
              )}
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { CategoryInfo } from '../../types';
import { useStore } from '../../store/useStore';

export function CategoryBar({ categories }: { categories: CategoryInfo[] }) {
  const active = useStore((s) => s.activeCategories);
  const toggle = useStore((s) => s.toggleCategory);
  const clear = useStore((s) => s.clearCategories);

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const count = active.size;
  const label = count === 0 ? 'All categories' : `${count} selected`;

  return (
    <div ref={rootRef} className="pointer-events-auto relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="eyebrow flex min-w-[190px] items-center justify-between gap-3 rounded-sm border border-hairline bg-lacquer-deep/90 px-4 py-2.5 text-champagne transition-colors hover:border-hairline-gold"
      >
        <span className="flex items-center gap-2">
          <span className={count ? 'text-kinpaku' : 'text-muted'}>Filter</span>
          <span className="text-faint">·</span>
          <span className={count ? 'text-champagne' : 'text-muted'}>{label}</span>
        </span>
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        >
          <path d="M1 3.5 L5 7 L9 3.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </button>

      {/* Menu */}
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="animate-fade-up absolute left-0 top-full z-30 mt-2 w-[248px] overflow-hidden rounded-sm border border-hairline-gold bg-lacquer shadow-setback"
        >
          <button
            onClick={clear}
            className="eyebrow flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-graphite"
            style={{ color: count === 0 ? undefined : 'oklch(62% 0 0)' }}
          >
            <span className={count === 0 ? 'text-kinpaku' : ''}>All categories</span>
            {count === 0 && <span className="text-kinpaku">✓</span>}
          </button>

          <div className="seam" />

          <ul className="max-h-[46vh] overflow-y-auto py-1 mw-scroll">
            {categories.map((c) => {
              const on = active.has(c.slug);
              return (
                <li key={c.slug}>
                  <button
                    role="option"
                    aria-selected={on}
                    onClick={() => toggle(c.slug)}
                    className="group flex w-full items-center gap-2.5 px-4 py-2 text-left transition-colors hover:bg-graphite"
                    title={c.description}
                  >
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full transition-transform group-hover:scale-125"
                      style={{ background: c.color, opacity: on ? 1 : 0.4 }}
                    />
                    <span
                      className="eyebrow flex-1"
                      style={{ color: on ? c.color : 'oklch(72% 0 0)' }}
                    >
                      {c.label}
                    </span>
                    <span className="eyebrow tabular-nums text-mute-deep">{c.count}</span>
                    <span
                      className={`eyebrow w-3 text-kinpaku transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`}
                    >
                      ✓
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

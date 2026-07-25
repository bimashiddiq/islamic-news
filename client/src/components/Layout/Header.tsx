export function Header() {
  return (
    <header className="pointer-events-none absolute left-0 top-0 z-20 flex w-full items-center justify-between px-6 py-5">
      <div className="pointer-events-auto flex items-center gap-3">
        {/* Carved-tile mark: solid kinpaku square split by a diagonal slash */}
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
          <rect x="1" y="1" width="32" height="32" rx="2" fill="oklch(84% 0.19 80.46)" />
          <path d="M9 25 L25 9" stroke="oklch(4% 0.004 95)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="leading-none">
          <div
            className="font-display uppercase text-champagne"
            style={{ fontWeight: 400, letterSpacing: '0.15em', fontSize: '1.25rem', lineHeight: 1 }}
          >
            Muslim World
          </div>
          <div className="eyebrow mt-1.5 text-muted">Live news · the global ummah</div>
        </div>
      </div>
    </header>
  );
}

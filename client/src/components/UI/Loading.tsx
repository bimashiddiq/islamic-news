export function Loading({ label = 'Rendering the globe' }: { label?: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-5">
      <div className="relative h-14 w-14">
        <div className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-kinpaku" style={{ animationDuration: '1.1s' }} />
        <div className="absolute inset-2 animate-spin rounded-full border border-transparent border-t-patina" style={{ animationDuration: '1.6s', animationDirection: 'reverse' }} />
      </div>
      <p className="eyebrow text-muted">{label}</p>
    </div>
  );
}

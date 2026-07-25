import type { Stats } from '../../types';
import { relativeTime } from '../../utils/time';

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-display tabular-nums text-champagne" style={{ fontWeight: 300, fontSize: '1.35rem', lineHeight: 1 }}>
        {value}
      </span>
      <span className="eyebrow text-faint">{label}</span>
    </div>
  );
}

export function StatsBar({ stats }: { stats: Stats | null }) {
  return (
    <div className="pointer-events-auto flex items-center gap-5 rounded-sm border border-hairline bg-lacquer-deep/90 px-5 py-2.5">
      <Metric value={stats ? String(stats.cities) : '—'} label="Cities" />
      <span className="h-6 w-px bg-hairline" aria-hidden="true" />
      <Metric value={stats ? stats.stories.toLocaleString() : '—'} label="Stories" />
      <span className="h-6 w-px bg-hairline" aria-hidden="true" />
      <div className="flex items-center gap-2">
        <span className="live-dot inline-block h-2 w-2 rounded-full bg-patina" />
        <span className="eyebrow text-patina">
          {stats?.lastFetch ? relativeTime(stats.lastFetch) : 'Live'}
        </span>
      </div>
    </div>
  );
}

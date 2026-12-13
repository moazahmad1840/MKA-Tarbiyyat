import { ACTIVITY_CATEGORIES, CATEGORY_META, formatMonthLabel } from '../data/rules';
import { formatPoints, roundHalf } from '../services/scoringEngine';
import { CategoryBreakdown } from '../types/tarbiyyat';

export function CategoryBreakdownChart({
  breakdown,
  emptyLabel = 'No activity points recorded for this period yet.',
}: {
  breakdown: CategoryBreakdown;
  emptyLabel?: string;
}) {
  const rows = ACTIVITY_CATEGORIES.map((cat) => ({
    cat,
    label: CATEGORY_META[cat].shortLabel,
    color: CATEGORY_META[cat].color,
    value: breakdown[cat] || 0,
  })).filter((r) => r.value > 0);

  const total = roundHalf(rows.reduce((sum, r) => sum + r.value, 0));

  if (total === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 text-center text-sm text-slate-500">
        {emptyLabel}
      </div>
    );
  }

  rows.sort((a, b) => b.value - a.value);
  const maxVal = rows[0].value;

  return (
    <div className="space-y-3">
      {/* Stacked distribution bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-md bg-slate-100" aria-hidden="true">
        {rows.map((row) => (
          <div
            key={row.cat}
            style={{
              width: `${Math.max(2, (row.value / total) * 100)}%`,
              backgroundColor: row.color,
            }}
            title={`${row.label}: ${formatPoints(row.value)} pts`}
          />
        ))}
      </div>

      {/* Horizontal bars with tabular numbers */}
      <div className="space-y-2.5 pt-1">
        {rows.map((row) => {
          const pct = Math.round((row.value / total) * 100);
          return (
            <div key={row.cat} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{row.label}</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {formatPoints(row.value)} pts <span className="text-slate-400">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                <div
                  className="h-full rounded-sm transition-transform duration-200"
                  style={{
                    width: `${Math.max(4, (row.value / maxVal) * 100)}%`,
                    backgroundColor: row.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface MonthlyTrendPoint {
  monthKey: string;
  activityPoints: number;
  discretionaryPoints: number;
  totalPoints: number;
  activeParticipants?: number;
}

export function MonthlyTrendChart({ data }: { data: MonthlyTrendPoint[] }) {
  if (data.length === 0) return null;

  const maxTotal = Math.max(10, ...data.map((d) => d.totalPoints));

  return (
    <div className="space-y-4">
      <div
        className="grid gap-3 sm:gap-4 items-end h-44 pt-4"
        style={{ gridTemplateColumns: `repeat(${Math.min(6, Math.max(1, data.length))}, minmax(0, 1fr))` }}
      >
        {data.map((point) => {
          const totalPct = Math.max(6, Math.round((point.totalPoints / maxTotal) * 100));
          const discPct =
            point.totalPoints > 0
              ? Math.round((point.discretionaryPoints / point.totalPoints) * 100)
              : 0;
          const shortMonth = formatMonthLabel(point.monthKey).split(' ')[0].slice(0, 3);
          const year = point.monthKey.slice(0, 4);

          return (
            <div key={point.monthKey} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">
                {formatPoints(point.totalPoints)}
              </span>
              <div className="relative flex w-full max-w-[56px] flex-1 items-end">
                <div
                  className="flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-emerald-700 transition-all"
                  style={{ height: `${totalPct}%` }}
                  title={`${formatMonthLabel(point.monthKey)}: ${formatPoints(point.activityPoints)} activity + ${formatPoints(point.discretionaryPoints)} discretionary`}
                >
                  {discPct > 0 && (
                    <div
                      className="w-full bg-blue-600"
                      style={{ height: `${discPct}%` }}
                    />
                  )}
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs font-medium text-slate-700">{shortMonth}</p>
                <p className="text-[11px] tabular-nums text-slate-400">{year}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-700" aria-hidden="true" />
          Activity Points
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" aria-hidden="true" />
          Discretionary Awards
        </span>
      </div>
    </div>
  );
}

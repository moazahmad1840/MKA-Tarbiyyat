import { BookOpen, ChevronDown, ChevronUp, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_RULES,
  CATEGORY_META,
  formatMonthLabel,
  formatShortDate,
} from '../../data/rules';
import { formatPoints, getAllMonthKeys, roundHalf } from '../../services/scoringEngine';
import { ActivityCategory, ActivityLog, DatabaseState, User } from '../../types/tarbiyyat';

interface ActivityHistoryViewProps {
  state: DatabaseState;
  currentUser: User;
  onOpenLogger: () => void;
  onEditLog: (log: ActivityLog) => void;
  onDeleteLog: (logId: string) => void;
}

export function ActivityHistoryView({
  state,
  currentUser,
  onOpenLogger,
  onEditLog,
  onDeleteLog,
}: ActivityHistoryViewProps) {
  const [filterMonth, setFilterMonth] = useState<string>(state.activeMonthKey);
  const [filterCategory, setFilterCategory] = useState<'ALL' | ActivityCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showMatrix, setShowMatrix] = useState<boolean>(false);

  const monthKeys = useMemo(() => getAllMonthKeys(state).reverse(), [state]);

  const myLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.activityLogs
      .filter((log) => {
        if (log.userId !== currentUser.id) return false;
        if (filterMonth !== 'ALL' && log.monthKey !== filterMonth) return false;
        if (filterCategory !== 'ALL' && log.category !== filterCategory) return false;
        if (q) {
          const text = `${log.activityLabel} ${log.notes || ''}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate));
  }, [state.activityLogs, currentUser.id, filterMonth, filterCategory, searchQuery]);

  const filteredTotal = roundHalf(myLogs.reduce((sum, l) => sum + l.totalPoints, 0));

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Log &amp; Activity History</h1>
          <p className="text-sm text-slate-500">
            Inspect your logged entries or add new activities for {formatMonthLabel(state.activeMonthKey)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowMatrix((v) => !v)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4 text-slate-500" />
            <span>Official Points Matrix</span>
            {showMatrix ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenLogger}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Log Activity</span>
          </button>
        </div>
      </div>

      {/* Collapsible Official Points Matrix */}
      {showMatrix && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">
              Official MKA Rotherham Points &amp; Activity Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Reference rules enforced automatically by the platform scoring engine.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 font-semibold text-slate-600">
                  <th className="py-2.5 pl-5 pr-3">Category</th>
                  <th className="px-3 py-2.5">Activity</th>
                  <th className="px-3 py-2.5">Variant / Condition</th>
                  <th className="px-3 py-2.5 text-right">Points</th>
                  <th className="py-2.5 pl-3 pr-5">Frequency / Cap Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ACTIVITY_RULES.map((rule) => (
                  <tr key={rule.code} className="hover:bg-slate-50/60">
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-700 whitespace-nowrap">
                      {CATEGORY_META[rule.category].label}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{rule.name}</td>
                    <td className="px-3 py-2.5 text-slate-600">{rule.variant}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-emerald-800">
                      {formatPoints(rule.points)}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-slate-500">{rule.frequencyRule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Filterable Activity History Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">My Activity History</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Showing {myLogs.length} {myLogs.length === 1 ? 'entry' : 'entries'} · Total{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {formatPoints(filteredTotal)} pts
                </span>
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activity or notes..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-700 focus:outline-none"
            >
              <option value="ALL">All Months</option>
              {monthKeys.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)} {mk === state.activeMonthKey ? '(Active)' : '(Closed)'}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as 'ALL' | ActivityCategory)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-700 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {ACTIVITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {myLogs.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No activity entries found.</p>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your filters or log a new activity for {formatMonthLabel(state.activeMonthKey)}.
            </p>
            <button
              type="button"
              onClick={onOpenLogger}
              className="mt-4 h-9 rounded-lg bg-emerald-800 px-4 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Log Activity
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Date</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Activity</th>
                  <th className="px-3 py-3 text-right">Qty</th>
                  <th className="px-3 py-3 text-right">Points</th>
                  <th className="px-3 py-3">Notes</th>
                  <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myLogs.map((log) => {
                  const canMutate = log.monthKey === state.activeMonthKey;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatShortDate(log.activityDate)}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {CATEGORY_META[log.category].shortLabel}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-900">
                        {log.activityLabel}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                        {log.quantity}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold tabular-nums text-emerald-800 whitespace-nowrap">
                        +{formatPoints(log.totalPoints)}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500 max-w-xs truncate">
                        {log.notes || '—'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        {canMutate ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditLog(log)}
                              aria-label={`Edit ${log.activityLabel}`}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLog(log.id)}
                              aria-label={`Delete ${log.activityLabel}`}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Closed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

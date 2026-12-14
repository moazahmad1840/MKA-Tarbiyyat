import { Award, Calendar, CheckCircle2, Medal, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACTIVITY_CATEGORIES, CATEGORY_META, formatMonthLabel, formatShortDate } from '../../data/rules';
import {
  computeCumulativeRankings,
  computeMonthlyRankings,
  formatPoints,
  getAllMonthKeys,
  roundHalf,
} from '../../services/scoringEngine';
import { DatabaseState, UserRole } from '../../types/tarbiyyat';
import { PodiumHero } from '../PodiumHero';
import { MedalMarker } from '../ui/Badges';

interface LeaderboardsViewProps {
  state: DatabaseState;
  viewerRole: UserRole;
  currentUserId?: string;
  initialSubTab?: 'current' | 'cumulative' | 'historical';
  onFinaliseMonth?: (monthKey: string) => Promise<void> | void;
}

export function LeaderboardsView({
  state,
  viewerRole,
  currentUserId,
  initialSubTab = 'current',
  onFinaliseMonth,
}: LeaderboardsViewProps) {
  const [subTab, setSubTab] = useState<'current' | 'cumulative' | 'historical'>(initialSubTab);
  const [isFinalising, setIsFinalising] = useState(false);

  const allMonths = useMemo(() => getAllMonthKeys(state).reverse(), [state]);
  const pastMonths = useMemo(
    () => allMonths.filter((m) => m !== state.activeMonthKey),
    [allMonths, state.activeMonthKey]
  );
  const [selectedHistMonth, setSelectedHistMonth] = useState<string>(
    pastMonths[0] || state.activeMonthKey
  );

  useEffect(() => {
    if (!allMonths.includes(selectedHistMonth)) {
      setSelectedHistMonth(pastMonths[0] || state.activeMonthKey);
    }
  }, [allMonths, pastMonths, selectedHistMonth, state.activeMonthKey]);

  const activeRankings = useMemo(
    () => computeMonthlyRankings(state, state.activeMonthKey),
    [state]
  );
  const cumulativeRankings = useMemo(() => computeCumulativeRankings(state), [state]);
  const histRankings = useMemo(
    () => computeMonthlyRankings(state, selectedHistMonth),
    [state, selectedHistMonth]
  );

  const activeTotalPoints = useMemo(
    () => roundHalf(activeRankings.reduce((sum, r) => sum + r.totalPoints, 0)),
    [activeRankings]
  );
  const activeParticipants = useMemo(
    () => activeRankings.filter((r) => r.totalPoints > 0).length,
    [activeRankings]
  );

  const [yr, mo] = state.activeMonthKey.split('-').map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const daysRemaining =
    currentMonthKey === state.activeMonthKey
      ? Math.max(0, daysInMonth - now.getDate())
      : Math.max(0, daysInMonth - 14);

  const histSnapshot = state.monthlyStandings.find((s) => s.monthKey === selectedHistMonth);
  const isHistClosed = histSnapshot?.status === 'CLOSED' || selectedHistMonth !== state.activeMonthKey;

  const handleFinaliseClick = async () => {
    if (!onFinaliseMonth || isFinalising) return;
    setIsFinalising(true);
    try {
      await onFinaliseMonth(selectedHistMonth);
    } finally {
      setIsFinalising(false);
    }
  };

  const renderMonthlyStandingsTable = (
    rankings: ReturnType<typeof computeMonthlyRankings>,
    monthKey: string
  ) => (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Full Monthly Standings · {formatMonthLabel(monthKey)}
          </h3>
          <p className="text-xs text-slate-500">
            {rankings.length} approved Khuddam · Activity points + Qaid discretionary awards
          </p>
        </div>
      </div>

      {rankings.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          No approved Khuddam in standings yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-5 pr-3">Rank</th>
                <th className="px-3 py-3">Khadim</th>
                <th className="px-3 py-3">Top Category</th>
                <th className="px-3 py-3 text-right">Activity Pts</th>
                <th className="px-3 py-3 text-right">Discretionary</th>
                <th className="py-3 pl-3 pr-5 text-right">Total Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rankings.map((row) => {
                const isMe = row.userId === currentUserId;
                return (
                  <tr
                    key={row.userId}
                    className={`transition-colors hover:bg-slate-50/70 ${
                      isMe ? 'bg-emerald-50/50' : ''
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                          #{row.rank}
                        </span>
                        {row.medal && <MedalMarker medal={row.medal} isTied={row.isTied} compact />}
                        {!row.medal && row.isTied && (
                          <span className="text-xs text-slate-500">(Tied)</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-900">
                        {row.fullName}
                        {isMe && (
                          <span className="ml-2 text-xs font-medium text-emerald-700">· You</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{row.area || 'Rotherham'}</div>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {row.topCategory ? (
                        <span>
                          {CATEGORY_META[row.topCategory].shortLabel}{' '}
                          <span className="font-mono tabular-nums text-slate-400">
                            ({formatPoints(row.categoryBreakdown[row.topCategory])})
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">No entries yet</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPoints(row.activityPoints)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                      {row.discretionaryPoints > 0 ? (
                        <span className="font-semibold text-blue-700">
                          +{formatPoints(row.discretionaryPoints)}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                      {formatPoints(row.totalPoints)} pts
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Segmented sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setSubTab('current')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'current'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Current Month ({formatMonthLabel(state.activeMonthKey)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cumulative')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'cumulative'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cumulative Leaderboard
          </button>
          <button
            type="button"
            onClick={() => setSubTab('historical')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'historical'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Historical Rankings
          </button>
        </div>
      </div>

      {subTab === 'current' && (
        <div className="space-y-6">
          {/* Active competition summary strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Active Period</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {formatMonthLabel(state.activeMonthKey)}
              </p>
              <p className="mt-1 text-xs text-emerald-700 font-medium tabular-nums">
                {daysRemaining} days remaining
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Majlis Points Logged</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {formatPoints(activeTotalPoints)} pts
              </p>
              <p className="mt-1 text-xs text-slate-500">Across all 7 Tarbiyyat categories</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Active Participants</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {activeParticipants} / {activeRankings.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Approved Khuddam with points logged</p>
            </div>
          </div>

          <PodiumHero
            monthKey={state.activeMonthKey}
            isClosed={false}
            rankings={activeRankings}
          />

          {renderMonthlyStandingsTable(activeRankings, state.activeMonthKey)}
        </div>
      )}

      {subTab === 'cumulative' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Cumulative Leaderboard (All-Time / YTD)
              </h2>
              <p className="text-xs text-slate-500">
                Combined activity points and discretionary awards across {allMonths.length} competition months
              </p>
            </div>
          </div>

          {cumulativeRankings.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No approved Khuddam in cumulative standings yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 pl-5 pr-3">Rank</th>
                    <th className="px-3 py-3">Khadim</th>
                    <th className="px-3 py-3 text-right">Monthly Avg</th>
                    <th className="px-3 py-3">Medals Won</th>
                    <th className="px-3 py-3">Recognitions</th>
                    <th className="py-3 pl-3 pr-5 text-right">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cumulativeRankings.map((row) => {
                    const isMe = row.userId === currentUserId;
                    return (
                      <tr
                        key={row.userId}
                        className={`transition-colors hover:bg-slate-50/70 ${
                          isMe ? 'bg-emerald-50/50' : ''
                        }`}
                      >
                        <td className="py-3.5 pl-5 pr-3 font-mono text-sm font-bold tabular-nums text-slate-900">
                          #{row.rank}
                          {row.isTied ? ' (Tied)' : ''}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {row.fullName}
                            {isMe && (
                              <span className="ml-2 text-xs font-medium text-emerald-700">· You</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {row.area || 'Rotherham'} · {row.activeMonths} active months
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono tabular-nums text-slate-700">
                          {formatPoints(row.monthlyAverage)} pts/mo
                        </td>
                        <td className="px-3 py-3.5">
                          {row.goldCount + row.silverCount + row.bronzeCount === 0 ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
                              {row.goldCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <Trophy className="h-3.5 w-3.5" /> {row.goldCount}G
                                </span>
                              )}
                              {row.silverCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <Medal className="h-3.5 w-3.5" /> {row.silverCount}S
                                </span>
                              )}
                              {row.bronzeCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-orange-700">
                                  <Award className="h-3.5 w-3.5" /> {row.bronzeCount}B
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600">
                          {row.badges.length > 0 ? (
                            <span>
                              {row.badges.slice(0, 2).join(' · ')}
                              {row.badges.length > 2 ? ` +${row.badges.length - 2} more` : ''}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                          {formatPoints(row.totalPoints)} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'historical' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Calendar className="h-5 w-5 text-slate-500" />
              <div>
                <label htmlFor="hist-month-select" className="block text-xs font-medium text-slate-500">
                  Select Competition Month
                </label>
                <select
                  id="hist-month-select"
                  value={selectedHistMonth}
                  onChange={(e) => setSelectedHistMonth(e.target.value)}
                  className="mt-0.5 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  {allMonths.map((mk) => (
                    <option key={mk} value={mk}>
                      {formatMonthLabel(mk)} {mk === state.activeMonthKey ? '(Active)' : '(Closed)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {histSnapshot?.finalisedAt && (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Finalised {formatShortDate(histSnapshot.finalisedAt)}
                </span>
              )}
              {viewerRole === 'QAID' && onFinaliseMonth && (
                <button
                  type="button"
                  disabled={isFinalising}
                  onClick={handleFinaliseClick}
                  className="h-9 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isFinalising ? 'Finalising...' : 'Finalise Month & Record Medals'}
                </button>
              )}
            </div>
          </div>

          <PodiumHero
            monthKey={selectedHistMonth}
            isClosed={isHistClosed}
            rankings={histRankings}
          />

          {/* Category Totals Summary for selected month */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              Majlis Category Breakdown · {formatMonthLabel(selectedHistMonth)}
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {ACTIVITY_CATEGORIES.map((cat) => {
                const catSum = roundHalf(
                  histRankings.reduce((sum, r) => sum + (r.categoryBreakdown[cat] || 0), 0)
                );
                return (
                  <div
                    key={cat}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <p className="text-xs font-medium text-slate-500 truncate">
                      {CATEGORY_META[cat].shortLabel}
                    </p>
                    <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                      {formatPoints(catSum)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {renderMonthlyStandingsTable(histRankings, selectedHistMonth)}
        </div>
      )}
    </div>
  );
}

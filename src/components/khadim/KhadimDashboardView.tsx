import { Award, Check, Plus, Sparkles, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { ACTIVITY_RULES, CATEGORY_META, formatMonthLabel, formatShortDate } from '../../data/rules';
import {
  computeCumulativeRankings,
  computeMonthlyRankings,
  emptyCategoryBreakdown,
  formatPoints,
  getDailySalatCount,
} from '../../services/scoringEngine';
import { DatabaseState, User } from '../../types/tarbiyyat';
import { CategoryBreakdownChart } from '../Charts';
import { AwardTypeMarker } from '../ui/Badges';

interface KhadimDashboardViewProps {
  state: DatabaseState;
  currentUser: User;
  todayDate: string;
  isBusy?: boolean;
  onQuickLog: (activityCode: string) => void;
  onOpenFullLogger: () => void;
  onNavigateTab: (tab: 'history' | 'leaderboards' | 'awards') => void;
}

export function KhadimDashboardView({
  state,
  currentUser,
  todayDate,
  isBusy = false,
  onQuickLog,
  onOpenFullLogger,
  onNavigateTab,
}: KhadimDashboardViewProps) {
  const monthlyRankings = useMemo(
    () => computeMonthlyRankings(state, state.activeMonthKey),
    [state]
  );
  const cumulativeRankings = useMemo(
    () => computeCumulativeRankings(state),
    [state]
  );

  const myMonthly = useMemo(
    () => monthlyRankings.find((r) => r.userId === currentUser.id),
    [monthlyRankings, currentUser.id]
  );
  const myCumulative = useMemo(
    () => cumulativeRankings.find((r) => r.userId === currentUser.id),
    [cumulativeRankings, currentUser.id]
  );

  // Compute points behind the next higher rank
  const rankProgressHint = useMemo(() => {
    if (!myMonthly) return 'Log activities to join the standings';
    if (myMonthly.rank === 1 && myMonthly.totalPoints > 0) {
      return myMonthly.isTied ? 'Tied for 1st place' : 'Leading 1st place';
    }
    if (myMonthly.totalPoints === 0) {
      return 'Log your first activity this month';
    }
    const above = [...monthlyRankings]
      .reverse()
      .find((r) => r.totalPoints > myMonthly.totalPoints);
    if (above) {
      const diff = Math.round((above.totalPoints - myMonthly.totalPoints) * 2) / 2;
      return `${formatPoints(diff)} pts behind #${above.rank}`;
    }
    return 'Log activities to join the standings';
  }, [myMonthly, monthlyRankings]);

  const todaySalatCount = useMemo(
    () => getDailySalatCount(state, currentUser.id, todayDate),
    [state, currentUser.id, todayDate]
  );
  const todayQuranLogged = useMemo(
    () =>
      state.activityLogs.some(
        (l) =>
          l.userId === currentUser.id &&
          l.activityDate === todayDate &&
          l.activityCode === 'DAILY_QURAN'
      ),
    [state.activityLogs, currentUser.id, todayDate]
  );

  const myRecentLogs = useMemo(
    () =>
      state.activityLogs
        .filter((l) => l.userId === currentUser.id)
        .slice(0, 6),
    [state.activityLogs, currentUser.id]
  );

  const myRecognitionsAndAwards = useMemo(
    () =>
      state.discretionaryAwards
        .filter((a) => a.userId === currentUser.id)
        .sort((a, b) => b.awardDate.localeCompare(a.awardDate)),
    [state.discretionaryAwards, currentUser.id]
  );

  const totalMedals =
    (myCumulative?.goldCount || 0) +
    (myCumulative?.silverCount || 0) +
    (myCumulative?.bronzeCount || 0);

  return (
    <div className="space-y-6">
      {/* Welcome & Primary CTA strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Assalamu Alaikum, {currentUser.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {currentUser.area || 'Rotherham Majlis'} · {formatMonthLabel(state.activeMonthKey)} Competition
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFullLogger}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Log Activity</span>
        </button>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            {formatMonthLabel(state.activeMonthKey)} Points
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatPoints(myMonthly?.totalPoints || 0)} pts
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatPoints(myMonthly?.activityPoints || 0)} activity
            {myMonthly && myMonthly.discretionaryPoints > 0
              ? ` + ${formatPoints(myMonthly.discretionaryPoints)} discretionary`
              : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Current Monthly Rank</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            #{myMonthly?.rank || '—'}
            {myMonthly?.isTied ? <span className="ml-1 text-sm font-medium text-slate-500">(Tied)</span> : ''}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">{rankProgressHint}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Cumulative Total Points</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatPoints(myCumulative?.totalPoints || 0)} pts
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Rank #{myCumulative?.rank || '—'} overall · Avg {formatPoints(myCumulative?.monthlyAverage || 0)}/mo
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Medals &amp; Recognitions</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {totalMedals} Medals · {myCumulative?.recognitionCount || 0} Badges
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {myCumulative?.goldCount || 0} Gold · {myCumulative?.silverCount || 0} Silver · {myCumulative?.bronzeCount || 0} Bronze
          </p>
        </div>
      </div>

      {/* Main 2-column grid: Quick-Log Checklist + Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick-Log Daily Checklist */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Quick-Log Daily Checklist</h2>
              <p className="text-xs text-slate-500">
                Instant daily tracking for {formatShortDate(todayDate)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenFullLogger}
              className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              All {ACTIVITY_RULES.length} Activities
            </button>
          </div>

          <div className="mt-4 space-y-5">
            {/* Salat progress + quick buttons */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800">Daily Salat Prayers</span>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">
                  {todaySalatCount} / 5 logged today
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-emerald-700 transition-all"
                  style={{ width: `${Math.min(100, (todaySalatCount / 5) * 100)}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={isBusy || todaySalatCount >= 5}
                  onClick={() => onQuickLog('SALAT_MOSQUE')}
                  className="flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:border-emerald-700 hover:bg-emerald-50/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>+1 Mosque</span>
                  <span className="font-mono text-emerald-800">+5 pts</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy || todaySalatCount >= 5}
                  onClick={() => onQuickLog('SALAT_CONG_HOME')}
                  className="flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:border-emerald-700 hover:bg-emerald-50/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>+1 Cong. Home</span>
                  <span className="font-mono text-emerald-800">+2 pts</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy || todaySalatCount >= 5}
                  onClick={() => onQuickLog('SALAT_HOME')}
                  className="flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:border-emerald-700 hover:bg-emerald-50/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>+1 At Home</span>
                  <span className="font-mono text-emerald-800">+1 pt</span>
                </button>
              </div>
            </div>

            {/* Daily Quran Recitation */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">Daily Holy Quran Recitation</p>
                <p className="text-xs text-slate-500">1 entry per calendar day · +2 pts</p>
              </div>
              {todayQuranLogged ? (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0">
                  <Check className="h-4 w-4" />
                  <span>Logged Today</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onQuickLog('DAILY_QURAN')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log Recitation (+2 pts)</span>
                </button>
              )}
            </div>

            {/* Weekly / Other shortcut buttons */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-medium text-slate-500 mb-2.5">Weekly &amp; Majlis Shortcuts</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onQuickLog('THIS_WEEK_HUZOOR')}
                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  + This Week with Huzoor (2.5 pts)
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onQuickLog('FRIDAY_SERMON_LIVE')}
                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  + Live Friday Sermon (5 pts)
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onQuickLog('SEJ_INDIVIDUAL')}
                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  + Individual SeJ (2.5 pts)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Category Breakdown */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Points Breakdown · {formatMonthLabel(state.activeMonthKey)}
              </h2>
              <p className="text-xs text-slate-500">
                Distribution of your activity points across Tarbiyyat categories
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('leaderboards')}
              className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              View Standings
            </button>
          </div>

          <div className="mt-4">
            <CategoryBreakdownChart
              breakdown={myMonthly?.categoryBreakdown || emptyCategoryBreakdown()}
              emptyLabel="No activity points logged yet this month. Use the Quick-Log checklist to start earning points."
            />
          </div>
        </section>
      </div>

      {/* Bottom 2-column grid: Recent Activity + Personal Recognitions & Awards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Activity Feed</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('history')}
              className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              Full History
            </button>
          </div>

          {myRecentLogs.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">You have not logged any activities yet.</p>
              <button
                type="button"
                onClick={onOpenFullLogger}
                className="mt-3 h-9 rounded-lg bg-emerald-800 px-4 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Log First Entry
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {myRecentLogs.map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {log.activityLabel}
                      {log.quantity > 1 ? ` × ${log.quantity}` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatShortDate(log.activityDate)} · {CATEGORY_META[log.category].shortLabel}
                      {log.notes ? ` · ${log.notes}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-emerald-800 shrink-0">
                    +{formatPoints(log.totalPoints)} pts
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">My Badges, Medals &amp; Awards</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('awards')}
              className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              Awards Ledger
            </button>
          </div>

          {myRecognitionsAndAwards.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Trophy className="mx-auto mb-2 h-6 w-6 text-slate-300" />
              <p>No medals or recognition badges received yet.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {myRecognitionsAndAwards.map((item) => (
                <li key={item.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <AwardTypeMarker awardType={item.awardType} />
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {item.points > 0 ? `+${item.points} pts · ` : ''}
                      {formatShortDate(item.awardDate)}
                    </span>
                  </div>
                  {item.badgeCategory && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{item.badgeCategory}</span>
                    </p>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

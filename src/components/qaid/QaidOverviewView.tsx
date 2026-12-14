import { ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useMemo } from 'react';
import { formatMonthLabel, formatShortDate } from '../../data/rules';
import {
  computeMonthlyRankings,
  formatPoints,
  getAllMonthKeys,
  roundHalf,
} from '../../services/scoringEngine';
import { DatabaseState } from '../../types/tarbiyyat';
import { MonthlyTrendChart } from '../Charts';
import { PodiumHero } from '../PodiumHero';

interface QaidOverviewViewProps {
  state: DatabaseState;
  onNavigateQaidTab: (tab: 'approvals' | 'winners' | 'awards' | 'audit') => void;
  onOpenDiscretionary: () => void;
  onOpenRecognition: () => void;
}

export function QaidOverviewView({
  state,
  onNavigateQaidTab,
  onOpenDiscretionary,
  onOpenRecognition,
}: QaidOverviewViewProps) {
  const approvedKhuddam = useMemo(
    () => state.users.filter((u) => u.role === 'KHADIM' && u.status === 'APPROVED'),
    [state.users]
  );
  const pendingUsers = useMemo(
    () => state.users.filter((u) => u.status === 'PENDING'),
    [state.users]
  );

  const activeRankings = useMemo(
    () => computeMonthlyRankings(state, state.activeMonthKey),
    [state]
  );
  const activeTotalPoints = useMemo(
    () => roundHalf(activeRankings.reduce((sum, r) => sum + r.totalPoints, 0)),
    [activeRankings]
  );
  const activeParticipants = useMemo(
    () => activeRankings.filter((r) => r.totalPoints > 0).length,
    [activeRankings]
  );

  const discretionaryAwards = useMemo(
    () =>
      state.discretionaryAwards.filter(
        (a) => a.awardType === 'DISCRETIONARY_100' || a.awardType === 'DISCRETIONARY_20'
      ),
    [state.discretionaryAwards]
  );

  const trendData = useMemo(() => {
    const monthKeys = getAllMonthKeys(state);
    return monthKeys.map((mk) => {
      const rankings = computeMonthlyRankings(state, mk);
      const activityPoints = roundHalf(rankings.reduce((s, r) => s + r.activityPoints, 0));
      const discretionaryPoints = roundHalf(
        rankings.reduce((s, r) => s + r.discretionaryPoints, 0)
      );
      const totalPoints = roundHalf(activityPoints + discretionaryPoints);
      return {
        monthKey: mk,
        activityPoints,
        discretionaryPoints,
        totalPoints,
      };
    });
  }, [state]);

  const recentAudits = useMemo(() => state.auditLogs.slice(0, 6), [state.auditLogs]);

  return (
    <div className="space-y-6">
      {/* Header & Qaid quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Qaid Administration Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            MKA Rotherham Majlis · {formatMonthLabel(state.activeMonthKey)} Oversight
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {pendingUsers.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateQaidTab('approvals')}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-4 w-4" />
              <span>Review {pendingUsers.length} Pending Approvals</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenRecognition}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4 text-emerald-700" />
            <span>Recognise Khadim</span>
          </button>
          <button
            type="button"
            onClick={onOpenDiscretionary}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Award Discretionary Points</span>
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Approved Khuddam</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {approvedKhuddam.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {activeParticipants} active in {formatMonthLabel(state.activeMonthKey)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateQaidTab('approvals')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/50"
        >
          <p className="text-xs font-medium text-slate-500">Pending Account Approvals</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {pendingUsers.length}
          </p>
          <p className="mt-1 text-xs font-medium text-amber-700">
            {pendingUsers.length > 0 ? 'Click to review queue' : 'All registrations reviewed'}
          </p>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            {formatMonthLabel(state.activeMonthKey)} Total Points
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatPoints(activeTotalPoints)} pts
          </p>
          <p className="mt-1 text-xs text-slate-500">Combined Majlis score</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateQaidTab('awards')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/50"
        >
          <p className="text-xs font-medium text-slate-500">Discretionary Awards Issued</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {discretionaryAwards.length}
          </p>
          <p className="mt-1 text-xs font-medium text-blue-700">
            View Awards Ledger
          </p>
        </button>
      </div>

      {/* Live Current Month Podium Preview */}
      <PodiumHero
        monthKey={state.activeMonthKey}
        isClosed={false}
        rankings={activeRankings}
      />

      {/* Trend Chart & Recent Audit Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Participation Trend</h2>
              <p className="text-xs text-slate-500">
                Total Majlis points logged across the past 4 months
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateQaidTab('winners')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              Inspect Months
            </button>
          </div>
          <div className="mt-3">
            <MonthlyTrendChart data={trendData} />
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Audit Activity</h2>
              <p className="text-xs text-slate-500">Latest approvals, awards, and updates</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateQaidTab('audit')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              Full Audit Log
            </button>
          </div>

          {recentAudits.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No administrative or member activity recorded yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentAudits.map((entry) => (
                <li key={entry.id} className="py-3">
                  <p className="text-xs font-medium leading-relaxed text-slate-800">
                    {entry.summary}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                    {formatShortDate(entry.timestamp)} · {entry.action}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

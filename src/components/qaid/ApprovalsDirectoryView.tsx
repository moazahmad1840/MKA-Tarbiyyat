import { Check, Eye, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_META, formatMonthLabel, formatShortDate } from '../../data/rules';
import {
  computeCumulativeRankings,
  computeMonthlyRankings,
  emptyCategoryBreakdown,
  formatPoints,
} from '../../services/scoringEngine';
import { DatabaseState, User } from '../../types/tarbiyyat';
import { CategoryBreakdownChart } from '../Charts';
import { AwardTypeMarker, StatusMarker } from '../ui/Badges';

interface ApprovalsDirectoryViewProps {
  state: DatabaseState;
  onApproveUser: (userId: string) => Promise<void> | void;
  onRejectUser: (userId: string, note?: string) => Promise<void> | void;
  onRecogniseUser: (userId: string) => void;
  onAwardDiscretionaryUser: (userId: string) => void;
}

export function ApprovalsDirectoryView({
  state,
  onApproveUser,
  onRejectUser,
  onRecogniseUser,
  onAwardDiscretionaryUser,
}: ApprovalsDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingUser, setRejectingUser] = useState<User | null>(null);
  const [rejectionNote, setRejectionNote] = useState('');
  const [inspectingUser, setInspectingUser] = useState<User | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const pendingUsers = useMemo(
    () =>
      state.users
        .filter((u) => u.status === 'PENDING')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.users]
  );

  const approvedKhuddam = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.users
      .filter((u) => {
        if (u.role !== 'KHADIM' || u.status !== 'APPROVED') return false;
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          (u.area || '').toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [state.users, searchQuery]);

  const monthlyMap = useMemo(() => {
    const rankings = computeMonthlyRankings(state, state.activeMonthKey);
    return Object.fromEntries(rankings.map((r) => [r.userId, r]));
  }, [state]);

  const cumulativeMap = useMemo(() => {
    const rankings = computeCumulativeRankings(state);
    return Object.fromEntries(rankings.map((r) => [r.userId, r]));
  }, [state]);

  const handleApproveClick = async (userId: string) => {
    if (busyUserId) return;
    setBusyUserId(userId);
    try {
      await onApproveUser(userId);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingUser || busyUserId) return;
    setBusyUserId(rejectingUser.id);
    try {
      await onRejectUser(rejectingUser.id, rejectionNote.trim() || undefined);
      setRejectingUser(null);
      setRejectionNote('');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pending Approvals Queue */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Pending Khadim Approvals ({pendingUsers.length})
            </h1>
            <p className="text-xs text-slate-500">
              Verify new Rotherham Majlis registrations before granting access to logging and leaderboards.
            </p>
          </div>
        </div>

        {pendingUsers.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No pending registrations awaiting approval.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingUsers.map((applicant) => (
              <div
                key={applicant.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/60"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-sm font-bold text-slate-900">{applicant.fullName}</p>
                    <StatusMarker status={applicant.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {applicant.email}
                    {applicant.phone ? ` · ${applicant.phone}` : ''}
                    {applicant.area ? ` · ${applicant.area}` : ''}
                    {` · Submitted ${formatShortDate(applicant.createdAt)}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyUserId === applicant.id}
                    onClick={() => void handleApproveClick(applicant.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{busyUserId === applicant.id ? 'Approving...' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyUserId === applicant.id}
                    onClick={() => {
                      setRejectingUser(applicant);
                      setRejectionNote('');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approved Khuddam Directory */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Approved Khuddam Directory ({approvedKhuddam.length})
            </h2>
            <p className="text-xs text-slate-500">
              Inspect activity breakdowns, issue recognitions, or award discretionary points.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Khadim or neighbourhood..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>
        </div>

        {approvedKhuddam.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            {searchQuery.trim()
              ? 'No approved Khuddam match your search.'
              : 'No approved Khuddam yet. Approved members will appear here once vetted.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Khadim</th>
                  <th className="px-3 py-3">Neighbourhood</th>
                  <th className="px-3 py-3 text-right">
                    {formatMonthLabel(state.activeMonthKey).split(' ')[0]} Pts
                  </th>
                  <th className="px-3 py-3 text-right">Cumulative Pts</th>
                  <th className="px-3 py-3 text-right">Medals &amp; Badges</th>
                  <th className="py-3 pl-3 pr-5 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvedKhuddam.map((khadim) => {
                  const m = monthlyMap[khadim.id];
                  const c = cumulativeMap[khadim.id];
                  const medals = (c?.goldCount || 0) + (c?.silverCount || 0) + (c?.bronzeCount || 0);
                  return (
                    <tr key={khadim.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pl-5 pr-3">
                        <p className="font-semibold text-slate-900">{khadim.fullName}</p>
                        <p className="text-xs text-slate-500">{khadim.email}</p>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        {khadim.area || 'Rotherham'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {formatPoints(m?.totalPoints || 0)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {formatPoints(c?.totalPoints || 0)}
                      </td>
                      <td className="px-3 py-3 text-right text-xs tabular-nums text-slate-600">
                        {medals}M · {c?.recognitionCount || 0}B
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectingUser(khadim)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Breakdown</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRecogniseUser(khadim.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Recognise</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onAwardDiscretionaryUser(khadim.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-medium text-blue-800 hover:bg-blue-100"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>+100 pts</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reject Confirmation Modal */}
      {rejectingUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Reject Registration: {rejectingUser.fullName}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Optionally provide a reason for declining this registration.
            </p>
            <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
                placeholder="Optional rejection note (e.g. Duplicate account or outside Rotherham Majlis)"
                className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-red-600 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingUser(null)}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Khadim Breakdown Modal */}
      {inspectingUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{inspectingUser.fullName}</h3>
                <p className="text-xs text-slate-500">
                  {inspectingUser.area || 'Rotherham'} · {inspectingUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingUser(null)}
                aria-label="Close breakdown"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  {formatMonthLabel(state.activeMonthKey)} Category Breakdown
                </h4>
                <CategoryBreakdownChart
                  breakdown={
                    monthlyMap[inspectingUser.id]?.categoryBreakdown || emptyCategoryBreakdown()
                  }
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-sm font-bold text-slate-900 mb-2">
                  Recent Activity Entries
                </h4>
                <ul className="divide-y divide-slate-100">
                  {state.activityLogs
                    .filter((l) => l.userId === inspectingUser.id)
                    .slice(0, 6)
                    .map((log) => (
                      <li key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                        <div>
                          <p className="font-medium text-slate-900">
                            {log.activityLabel} {log.quantity > 1 ? `× ${log.quantity}` : ''}
                          </p>
                          <p className="text-slate-500">
                            {formatShortDate(log.activityDate)} · {CATEGORY_META[log.category].shortLabel}
                          </p>
                        </div>
                        <span className="font-mono font-bold tabular-nums text-emerald-800">
                          +{formatPoints(log.totalPoints)} pts
                        </span>
                      </li>
                    ))}
                </ul>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-sm font-bold text-slate-900 mb-2">
                  Awards &amp; Recognitions
                </h4>
                {state.discretionaryAwards.filter((a) => a.userId === inspectingUser.id).length === 0 ? (
                  <p className="text-xs text-slate-500">No awards or recognitions recorded yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {state.discretionaryAwards
                      .filter((a) => a.userId === inspectingUser.id)
                      .map((a) => (
                        <li key={a.id} className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <AwardTypeMarker awardType={a.awardType} />
                            <span className="font-mono tabular-nums text-slate-500">
                              {a.points > 0 ? `+${a.points} pts · ` : ''}
                              {formatShortDate(a.awardDate)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-slate-700">{a.reason}</p>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

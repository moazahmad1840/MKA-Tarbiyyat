import { ArrowUpDown, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatMonthLabel, formatShortDate } from '../../data/rules';
import { getAllMonthKeys } from '../../services/scoringEngine';
import { AwardType, DatabaseState, UserRole } from '../../types/tarbiyyat';
import { AwardTypeMarker } from '../ui/Badges';

interface AwardsLedgerViewProps {
  state: DatabaseState;
  viewerRole: UserRole;
  onOpenDiscretionaryModal?: (tier: 'DISCRETIONARY_100' | 'DISCRETIONARY_20') => void;
  onOpenRecognitionModal?: () => void;
}

export function AwardsLedgerView({
  state,
  viewerRole,
  onOpenDiscretionaryModal,
  onOpenRecognitionModal,
}: AwardsLedgerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | AwardType>('ALL');
  const [filterMonth, setFilterMonth] = useState<string>('ALL');
  const [filterUserId, setFilterUserId] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'points_desc'>('date_desc');

  const userMap = useMemo(
    () => Object.fromEntries(state.users.map((u) => [u.id, u])),
    [state.users]
  );

  const approvedKhuddam = useMemo(
    () =>
      state.users
        .filter((u) => u.role === 'KHADIM' && u.status === 'APPROVED')
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [state.users]
  );

  const monthKeys = useMemo(() => getAllMonthKeys(state).reverse(), [state]);

  // Recent Recognitions & Major Awards feed (top 6 non-medal recognitions/discretionary)
  const recognitionFeed = useMemo(
    () =>
      [...state.discretionaryAwards]
        .filter(
          (a) =>
            a.awardType === 'RECOGNITION' ||
            a.awardType === 'DISCRETIONARY_100' ||
            a.awardType === 'DISCRETIONARY_20'
        )
        .sort((a, b) => b.awardDate.localeCompare(a.awardDate))
        .slice(0, 6),
    [state.discretionaryAwards]
  );

  const filteredAwards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = state.discretionaryAwards.filter((awd) => {
      if (filterType !== 'ALL' && awd.awardType !== filterType) return false;
      if (filterMonth !== 'ALL' && awd.monthKey !== filterMonth) return false;
      if (filterUserId !== 'ALL' && awd.userId !== filterUserId) return false;
      if (q) {
        const recipient = userMap[awd.userId]?.fullName.toLowerCase() || '';
        const reason = awd.reason.toLowerCase();
        const badge = (awd.badgeCategory || '').toLowerCase();
        if (!recipient.includes(q) && !reason.includes(q) && !badge.includes(q)) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'points_desc') {
        if (b.points !== a.points) return b.points - a.points;
        return b.awardDate.localeCompare(a.awardDate);
      }
      if (sortBy === 'date_asc') {
        return a.awardDate.localeCompare(b.awardDate);
      }
      return b.awardDate.localeCompare(a.awardDate);
    });

    return list;
  }, [state.discretionaryAwards, filterType, filterMonth, filterUserId, searchQuery, sortBy, userMap]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterType !== 'ALL' ||
    filterMonth !== 'ALL' ||
    filterUserId !== 'ALL';

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('ALL');
    setFilterMonth('ALL');
    setFilterUserId('ALL');
  };

  return (
    <div className="space-y-6">
      {viewerRole === 'QAID' && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">100-pt Discretionary Award</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Award 100 points for extraordinary Khidmat-e-Khalq, leadership, or Majlis service. Requires citation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenDiscretionaryModal?.('DISCRETIONARY_100')}
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Award 100 Discretionary Points</span>
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">20-pt Standard Discretion</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Issue standard 20-point Qaid discretion for notable contributions and support.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenDiscretionaryModal?.('DISCRETIONARY_20')}
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Award 20-pt Discretion</span>
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recognise Participation</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Publish an honorary badge & citation to a Khadim&apos;s profile and the Rotherham feed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenRecognitionModal?.()}
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>Recognise Outstanding Khadim</span>
            </button>
          </div>
        </section>
      )}

      {/* Community Recognition Feed */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Majlis Recognition &amp; Honours Feed
            </h2>
            <p className="text-xs text-slate-500">
              Recent participation recognitions and discretionary citations across MKA Rotherham
            </p>
          </div>
        </div>

        {recognitionFeed.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-sm text-slate-500">
            No recognitions or discretionary honours have been published yet.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recognitionFeed.map((item) => {
              const recipient = userMap[item.userId];
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <AwardTypeMarker awardType={item.awardType} />
                      {item.points > 0 && (
                        <span className="font-mono text-xs font-bold tabular-nums text-blue-700">
                          +{item.points} pts
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900">
                      {recipient?.fullName || 'Khadim'}
                    </p>
                    {item.badgeCategory && (
                      <p className="mt-0.5 text-xs font-medium text-emerald-800">
                        {item.badgeCategory}
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.reason}</p>
                  </div>
                  <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-xs text-slate-400 tabular-nums">
                    {formatShortDate(item.awardDate)} · Awarded by {userMap[item.awardedBy]?.fullName || 'Qaid'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Searchable & Filterable Awards Ledger */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Official Awards Ledger</h2>
              <p className="text-xs text-slate-500">
                Unified historical register of monthly medals, participation recognitions, and discretionary points ({filteredAwards.length} records)
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>

          {/* Filters toolbar */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recipient name or citation..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by award type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'ALL' | AwardType)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-700 focus:outline-none"
            >
              <option value="ALL">All Award Types</option>
              <option value="DISCRETIONARY_100">100-pt Discretionary</option>
              <option value="DISCRETIONARY_20">20-pt Discretion</option>
              <option value="RECOGNITION">Participation Recognition</option>
              <option value="MONTHLY_GOLD">Monthly Gold</option>
              <option value="MONTHLY_SILVER">Monthly Silver</option>
              <option value="MONTHLY_BRONZE">Monthly Bronze</option>
            </select>

            <select
              aria-label="Filter by month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-700 focus:outline-none"
            >
              <option value="ALL">All Months</option>
              {monthKeys.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter by Khadim"
                value={filterUserId}
                onChange={(e) => setFilterUserId(e.target.value)}
                className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-700 focus:outline-none"
              >
                <option value="ALL">All Khuddam</option>
                {approvedKhuddam.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  setSortBy((prev) =>
                    prev === 'date_desc'
                      ? 'points_desc'
                      : prev === 'points_desc'
                      ? 'date_asc'
                      : 'date_desc'
                  )
                }
                title="Cycle sort order"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>
                  {sortBy === 'date_desc' ? 'Newest' : sortBy === 'date_asc' ? 'Oldest' : 'Points'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {filteredAwards.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No awards match the selected filters.</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing or adjusting your search query and dropdown filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Date</th>
                  <th className="px-3 py-3">Recipient</th>
                  <th className="px-3 py-3">Award Type</th>
                  <th className="px-3 py-3 text-right">Points</th>
                  <th className="px-3 py-3">Reason / Citation</th>
                  <th className="px-3 py-3">Month</th>
                  <th className="py-3 pl-3 pr-5">Awarded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAwards.map((awd) => {
                  const recipient = userMap[awd.userId];
                  const qaid = userMap[awd.awardedBy];
                  return (
                    <tr key={awd.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatShortDate(awd.awardDate)}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        {recipient?.fullName || 'Unknown'}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <AwardTypeMarker awardType={awd.awardType} />
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-sm font-bold tabular-nums whitespace-nowrap">
                        {awd.points > 0 ? (
                          <span className="text-blue-700">+{awd.points}</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 max-w-md text-xs leading-relaxed text-slate-700">
                        {awd.badgeCategory && (
                          <span className="mr-1.5 font-semibold text-emerald-800">
                            [{awd.badgeCategory}]
                          </span>
                        )}
                        {awd.reason}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatMonthLabel(awd.monthKey)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-xs text-slate-600 whitespace-nowrap">
                        {qaid?.fullName || 'Qaid Majlis'}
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

import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatShortDate } from '../../data/rules';
import { AuditAction, DatabaseState } from '../../types/tarbiyyat';

export function AuditLogView({ state }: { state: DatabaseState }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState<'ALL' | AuditAction>('ALL');

  const userMap = useMemo(
    () => Object.fromEntries(state.users.map((u) => [u.id, u])),
    [state.users]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.auditLogs.filter((entry) => {
      if (filterAction !== 'ALL' && entry.action !== filterAction) return false;
      if (q) {
        const actorName = userMap[entry.actorId]?.fullName.toLowerCase() || '';
        const text = `${entry.summary} ${actorName} ${entry.action}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [state.auditLogs, filterAction, searchQuery, userMap]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h1 className="text-base font-bold text-slate-900">Administrative Audit Log</h1>
          <p className="text-xs text-slate-500">
            Chronological transparency record of account approvals, activity logs, month finalisations, and Qaid awards ({filtered.length} entries).
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search audit summary or actor..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by audit action"
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value as 'ALL' | AuditAction)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">All Action Types</option>
              <option value="APPROVE_USER">User Approvals</option>
              <option value="REJECT_USER">User Rejections</option>
              <option value="REGISTER_USER">New Registrations</option>
              <option value="AWARD_DISCRETIONARY_100">100-pt Discretionary Awards</option>
              <option value="AWARD_DISCRETIONARY_20">20-pt Discretionary Awards</option>
              <option value="ISSUE_RECOGNITION">Participations Recognised</option>
              <option value="FINALISE_MONTH">Month Finalisations</option>
              <option value="LOG_ACTIVITY">Activity Logs</option>
              <option value="UPDATE_ACTIVITY">Activity Updates</option>
              <option value="DELETE_ACTIVITY">Activity Deletions</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No audit log entries recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Timestamp</th>
                  <th className="px-3 py-3">Actor</th>
                  <th className="px-3 py-3">Action</th>
                  <th className="py-3 pl-3 pr-5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((entry) => {
                  const actor = userMap[entry.actorId];
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                        {formatShortDate(entry.timestamp)}
                      </td>
                      <td className="px-3 py-3 text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {actor?.fullName || entry.actorRole}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {entry.action}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-xs leading-relaxed text-slate-700">
                        {entry.summary}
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

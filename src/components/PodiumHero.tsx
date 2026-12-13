import { Award, Info, Medal, Trophy } from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_META, formatMonthLabel } from '../data/rules';
import { formatPoints } from '../services/scoringEngine';
import { RankedStanding } from '../types/tarbiyyat';

interface PodiumHeroProps {
  monthKey: string;
  isClosed: boolean;
  rankings: RankedStanding[];
}

export function PodiumHero({ monthKey, isClosed, rankings }: PodiumHeroProps) {
  const [showTieHelp, setShowTieHelp] = useState(false);

  const winners = rankings.filter((r) => r.medal !== null);
  const gold = winners.filter((r) => r.medal === 'GOLD');
  const silver = winners.filter((r) => r.medal === 'SILVER');
  const bronze = winners.filter((r) => r.medal === 'BRONZE');

  const slots = [
    {
      medal: 'GOLD' as const,
      title: '1st Place · Gold',
      entries: gold,
      borderCls: 'border-amber-200 bg-amber-50/40',
      iconCls: 'bg-amber-100 text-amber-700',
      Icon: Trophy,
    },
    {
      medal: 'SILVER' as const,
      title: '2nd Place · Silver',
      entries: silver,
      borderCls: 'border-slate-200 bg-slate-50/60',
      iconCls: 'bg-slate-200 text-slate-700',
      Icon: Medal,
    },
    {
      medal: 'BRONZE' as const,
      title: '3rd Place · Bronze',
      entries: bronze,
      borderCls: 'border-orange-200 bg-orange-50/40',
      iconCls: 'bg-orange-100 text-orange-800',
      Icon: Award,
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {isClosed ? 'Finalised Podium' : 'Live Competition Standings'} · {formatMonthLabel(monthKey)}
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">
            Monthly Tarbiyyat Podium Winners
          </h2>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowTieHelp((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Info className="h-3.5 w-3.5 text-slate-500" />
            <span>Tie-Handling Rule (1-2-2-4)</span>
          </button>
          {showTieHelp && (
            <div className="absolute right-0 z-20 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600 shadow-lg">
              <p className="font-semibold text-slate-900">Standard Competition Ranking (1-2-2-4)</p>
              <ul className="mt-2 space-y-1.5 list-disc pl-4">
                <li>Two tied for 1st both earn Gold; 2nd (Silver) is skipped and next is 3rd (Bronze).</li>
                <li>Two tied for 2nd both earn Silver; 3rd (Bronze) is skipped and next is 4th.</li>
                <li>Two or more tied for 3rd all earn Bronze.</li>
                <li>Only Khuddam with more than 0 points qualify for medals.</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {winners.length === 0 ? (
        <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-sm text-slate-500">
          No points have been logged for {formatMonthLabel(monthKey)} yet. Podium qualifiers appear once Khuddam earn more than 0 points.
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {slots.map((slot) => {
            const Icon = slot.Icon;
            const hasEntries = slot.entries.length > 0;
            const isTied = slot.entries.length > 1;
            return (
              <div
                key={slot.medal}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  hasEntries ? slot.borderCls : 'border-dashed border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {slot.title}
                    {isTied ? ' (Tied)' : ''}
                  </span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${slot.iconCls}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>

                {hasEntries ? (
                  <div className="mt-4 space-y-3 divide-y divide-slate-200/70">
                    {slot.entries.map((entry, idx) => (
                      <div key={entry.userId} className={idx > 0 ? 'pt-3' : ''}>
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-base font-bold text-slate-900 truncate">
                            {entry.fullName}
                          </p>
                          <p className="font-mono text-base font-bold tabular-nums text-slate-900 shrink-0">
                            {formatPoints(entry.totalPoints)} pts
                          </p>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {entry.area || 'Rotherham'}
                          {entry.topCategory ? ` · Top: ${CATEGORY_META[entry.topCategory].shortLabel}` : ''}
                        </p>
                        {entry.discretionaryPoints > 0 && (
                          <p className="mt-0.5 text-xs font-medium text-blue-700 tabular-nums">
                            Includes +{formatPoints(entry.discretionaryPoints)} discretionary pts
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 text-xs text-slate-500">
                    Skipped under 1-2-2-4 tie rule (higher rank tied).
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

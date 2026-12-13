import { Award, Medal, ShieldCheck, Sparkles, Star, Trophy } from 'lucide-react';
import { AwardType, MedalType, UserStatus } from '../../types/tarbiyyat';

export function MedalMarker({
  medal,
  isTied = false,
  compact = false,
}: {
  medal: MedalType;
  isTied?: boolean;
  compact?: boolean;
}) {
  if (!medal) return null;

  const config = {
    GOLD: {
      label: compact ? 'Gold' : isTied ? 'Gold (Tied)' : 'Gold · 1st',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Trophy className="h-3.5 w-3.5 text-amber-600 shrink-0" />,
    },
    SILVER: {
      label: compact ? 'Silver' : isTied ? 'Silver (Tied)' : 'Silver · 2nd',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: <Medal className="h-3.5 w-3.5 text-slate-600 shrink-0" />,
    },
    BRONZE: {
      label: compact ? 'Bronze' : isTied ? 'Bronze (Tied)' : 'Bronze · 3rd',
      cls: 'bg-orange-50 text-orange-800 border-orange-200',
      icon: <Award className="h-3.5 w-3.5 text-orange-700 shrink-0" />,
    },
  }[medal];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${config.cls}`}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
}

export function AwardTypeMarker({ awardType }: { awardType: AwardType }) {
  const map: Record<AwardType, { label: string; cls: string; icon: React.ReactNode }> = {
    DISCRETIONARY_100: {
      label: '100-pt Discretionary',
      cls: 'bg-blue-50 text-blue-800 border-blue-200',
      icon: <ShieldCheck className="h-3.5 w-3.5 text-blue-700 shrink-0" />,
    },
    DISCRETIONARY_20: {
      label: '20-pt Discretion',
      cls: 'bg-sky-50 text-sky-800 border-sky-200',
      icon: <Star className="h-3.5 w-3.5 text-sky-700 shrink-0" />,
    },
    RECOGNITION: {
      label: 'Recognition',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <Sparkles className="h-3.5 w-3.5 text-emerald-700 shrink-0" />,
    },
    MONTHLY_GOLD: {
      label: 'Monthly Gold',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Trophy className="h-3.5 w-3.5 text-amber-600 shrink-0" />,
    },
    MONTHLY_SILVER: {
      label: 'Monthly Silver',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: <Medal className="h-3.5 w-3.5 text-slate-600 shrink-0" />,
    },
    MONTHLY_BRONZE: {
      label: 'Monthly Bronze',
      cls: 'bg-orange-50 text-orange-800 border-orange-200',
      icon: <Award className="h-3.5 w-3.5 text-orange-700 shrink-0" />,
    },
  };

  const item = map[awardType];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${item.cls}`}
    >
      {item.icon}
      <span>{item.label}</span>
    </span>
  );
}

export function StatusMarker({ status }: { status: UserStatus }) {
  const map: Record<UserStatus, { label: string; cls: string }> = {
    APPROVED: {
      label: 'Approved',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    PENDING: {
      label: 'Pending Approval',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    REJECTED: {
      label: 'Rejected',
      cls: 'bg-red-50 text-red-700 border-red-200',
    },
  };

  const item = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

import {
  Award,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Menu,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trophy,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { ActivityModal } from './components/ActivityModal';
import { PendingApprovalScreen, RegistrationView } from './components/auth/RegistrationView';
import { ActivityHistoryView } from './components/khadim/ActivityHistoryView';
import { KhadimDashboardView } from './components/khadim/KhadimDashboardView';
import { ApprovalsDirectoryView } from './components/qaid/ApprovalsDirectoryView';
import { AuditLogView } from './components/qaid/AuditLogView';
import { QaidOverviewView } from './components/qaid/QaidOverviewView';
import { DiscretionaryAwardModal, RecognitionModal } from './components/QaidActionModals';
import { AwardsLedgerView } from './components/shared/AwardsLedgerView';
import { LeaderboardsView } from './components/shared/LeaderboardsView';
import { ToastContainer, ToastMessage, ToastVariant } from './components/ui/Toast';
import { formatMonthLabel } from './data/rules';
import { dbService } from './services/dbService';
import { formatPoints } from './services/scoringEngine';
import { ActivityLog, DatabaseState, RecognitionCategory } from './types/tarbiyyat';

type SessionMode = 'KHADIM' | 'QAID' | 'REGISTER';
type KhadimTab = 'dashboard' | 'history' | 'leaderboards' | 'awards';
type QaidTab = 'overview' | 'approvals' | 'winners' | 'awards' | 'audit';

const TODAY_DATE = '2026-12-13';

export default function App() {
  const [dbState, setDbState] = useState<DatabaseState>(() => dbService.getState());
  const [sessionMode, setSessionMode] = useState<SessionMode>('KHADIM');
  const [selectedKhadimId, setSelectedKhadimId] = useState<string>('usr_01');
  const [khadimTab, setKhadimTab] = useState<KhadimTab>('dashboard');
  const [qaidTab, setQaidTab] = useState<QaidTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<ActivityLog | null>(null);
  const [discretionaryModalOpen, setDiscretionaryModalOpen] = useState(false);
  const [discretionaryDefaultTier, setDiscretionaryDefaultTier] = useState<
    'DISCRETIONARY_100' | 'DISCRETIONARY_20'
  >('DISCRETIONARY_100');
  const [discretionaryTargetUserId, setDiscretionaryTargetUserId] = useState<string | undefined>(
    undefined
  );
  const [recognitionModalOpen, setRecognitionModalOpen] = useState(false);
  const [recognitionTargetUserId, setRecognitionTargetUserId] = useState<string | undefined>(
    undefined
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, variant, title, description }]);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const qaidUser = useMemo(
    () => dbState.users.find((u) => u.role === 'QAID') || dbState.users[0],
    [dbState.users]
  );

  const khadimUsers = useMemo(
    () =>
      dbState.users
        .filter((u) => u.role === 'KHADIM')
        .sort((a, b) => {
          if (a.status === b.status) return a.fullName.localeCompare(b.fullName);
          if (a.status === 'APPROVED') return -1;
          if (b.status === 'APPROVED') return 1;
          return a.status.localeCompare(b.status);
        }),
    [dbState.users]
  );

  const approvedKhuddam = useMemo(
    () => khadimUsers.filter((u) => u.status === 'APPROVED'),
    [khadimUsers]
  );

  const activeKhadim = useMemo(
    () =>
      khadimUsers.find((u) => u.id === selectedKhadimId) ||
      approvedKhuddam[0] ||
      khadimUsers[0],
    [khadimUsers, approvedKhuddam, selectedKhadimId]
  );

  const pendingCount = useMemo(
    () => dbState.users.filter((u) => u.status === 'PENDING').length,
    [dbState.users]
  );

  // Handlers
  const handleRegister = (payload: {
    fullName: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
  }) => {
    const { user, state } = dbService.registerKhadim(payload);
    setDbState(state);
    setSelectedKhadimId(user.id);
    setSessionMode('KHADIM');
    pushToast(
      'success',
      'Registration Submitted',
      `${user.fullName} is now queued for Qaid approval.`
    );
  };

  const handleQuickLog = (activityCode: string) => {
    if (!activeKhadim) return;
    try {
      const { state, log, warning } = dbService.logActivity(activeKhadim, {
        userId: activeKhadim.id,
        activityCode,
        quantity: 1,
        activityDate: TODAY_DATE,
      });
      setDbState(state);
      pushToast(
        warning ? 'warning' : 'success',
        `Logged +${formatPoints(log.totalPoints)} pts`,
        warning || `${log.activityLabel} recorded for ${TODAY_DATE}.`
      );
    } catch (err) {
      pushToast(
        'error',
        'Could not log activity',
        err instanceof Error ? err.message : 'Validation failed.'
      );
    }
  };

  const handleSaveActivityModal = (payload: {
    activityCode: string;
    quantity: number;
    activityDate: string;
    notes?: string;
  }) => {
    if (!activeKhadim) return;
    try {
      if (editingLog) {
        const { state, warning } = dbService.updateActivity(
          activeKhadim,
          editingLog.id,
          payload
        );
        setDbState(state);
        setActivityModalOpen(false);
        setEditingLog(null);
        pushToast(
          warning ? 'warning' : 'success',
          'Activity Updated',
          warning || 'Point totals and standings have been recalculated.'
        );
      } else {
        const { state, log, warning } = dbService.logActivity(activeKhadim, {
          userId: activeKhadim.id,
          ...payload,
        });
        setDbState(state);
        setActivityModalOpen(false);
        pushToast(
          warning ? 'warning' : 'success',
          `Logged +${formatPoints(log.totalPoints)} pts`,
          warning || `${log.activityLabel} added to ${formatMonthLabel(log.monthKey)}.`
        );
      }
    } catch (err) {
      pushToast(
        'error',
        'Validation Error',
        err instanceof Error ? err.message : 'Could not save activity.'
      );
    }
  };

  const handleDeleteActivity = (logId: string) => {
    if (!activeKhadim) return;
    try {
      const next = dbService.deleteActivity(activeKhadim, logId);
      setDbState(next);
      pushToast('info', 'Activity Removed', 'Your monthly and cumulative totals have been updated.');
    } catch (err) {
      pushToast(
        'error',
        'Unable to remove entry',
        err instanceof Error ? err.message : 'Delete failed.'
      );
    }
  };

  const handleApproveUser = (userId: string) => {
    try {
      const target = dbState.users.find((u) => u.id === userId);
      const next = dbService.approveUser(qaidUser, userId);
      setDbState(next);
      pushToast(
        'success',
        'Khadim Approved',
        `${target?.fullName || 'Member'} is now active on the MKA Rotherham platform.`
      );
    } catch (err) {
      pushToast('error', 'Approval Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRejectUser = (userId: string, note?: string) => {
    try {
      const target = dbState.users.find((u) => u.id === userId);
      const next = dbService.rejectUser(qaidUser, userId, note);
      setDbState(next);
      pushToast(
        'info',
        'Registration Rejected',
        `${target?.fullName || 'Applicant'} has been moved out of the pending queue.`
      );
    } catch (err) {
      pushToast('error', 'Rejection Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleAwardDiscretionary = (payload: {
    userId: string;
    tier: 'DISCRETIONARY_100' | 'DISCRETIONARY_20';
    reason: string;
    awardDate: string;
  }) => {
    try {
      const recipient = dbState.users.find((u) => u.id === payload.userId);
      const { state, award } = dbService.awardDiscretionaryPoints(qaidUser, payload);
      setDbState(state);
      setDiscretionaryModalOpen(false);
      pushToast(
        'success',
        `+${award.points} Discretionary Points Awarded`,
        `Credited to ${recipient?.fullName || 'Khadim'} for ${formatMonthLabel(award.monthKey)} and recorded in Awards Ledger.`
      );
    } catch (err) {
      pushToast('error', 'Award Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleIssueRecognition = (payload: {
    userId: string;
    badgeCategory: RecognitionCategory;
    reason: string;
    awardDate: string;
  }) => {
    try {
      const recipient = dbState.users.find((u) => u.id === payload.userId);
      const { state } = dbService.issueRecognition(qaidUser, payload);
      setDbState(state);
      setRecognitionModalOpen(false);
      pushToast(
        'success',
        'Recognition Published',
        `${payload.badgeCategory} badge issued to ${recipient?.fullName || 'Khadim'}.`
      );
    } catch (err) {
      pushToast('error', 'Recognition Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleFinaliseMonth = (monthKey: string) => {
    try {
      const next = dbService.finaliseMonth(qaidUser, monthKey);
      setDbState(next);
      pushToast(
        'success',
        `${formatMonthLabel(monthKey)} Finalised`,
        'Gold, Silver, and Bronze medals have been recorded in the official Awards Ledger.'
      );
    } catch (err) {
      pushToast('error', 'Finalisation Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleConfirmReset = () => {
    const fresh = dbService.resetDemoData();
    setDbState(fresh);
    setSelectedKhadimId('usr_01');
    setSessionMode('KHADIM');
    setKhadimTab('dashboard');
    setResetConfirmOpen(false);
    pushToast(
      'info',
      'Demo Data Restored',
      'All sample Khuddam, 4-month logs, pending registrations, and awards have been reset.'
    );
  };

  const khadimNavItems: { id: KhadimTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'My Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'history', label: 'Log & History', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'leaderboards', label: 'Leaderboards', icon: <Trophy className="h-4 w-4" /> },
    { id: 'awards', label: 'Awards & Feed', icon: <Award className="h-4 w-4" /> },
  ];

  const qaidNavItems: {
    id: QaidTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Qaid Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'approvals',
      label: 'Approvals & Directory',
      icon: <UserCheck className="h-4 w-4" />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { id: 'winners', label: 'Monthly & Historical', icon: <Trophy className="h-4 w-4" /> },
    { id: 'awards', label: 'Awards & Discretion', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 'audit', label: 'Audit Log', icon: <FileText className="h-4 w-4" /> },
  ];

  const breadcrumbLabel = (() => {
    if (sessionMode === 'REGISTER') return 'Registration / Join MKA Rotherham';
    if (sessionMode === 'QAID') {
      const found = qaidNavItems.find((n) => n.id === qaidTab);
      return `Qaid / ${found?.label || 'Overview'}`;
    }
    if (activeKhadim?.status !== 'APPROVED') {
      return `Khadim / ${activeKhadim?.fullName || 'Account'}`;
    }
    const found = khadimNavItems.find((n) => n.id === khadimTab);
    return `Khadim / ${found?.label || 'Dashboard'}`;
  })();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        {/* Brand Zone — clean 1-line wordmark */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            MKA Rotherham
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Period context */}
        <div className="border-b border-slate-100 px-5 py-3">
          <p className="text-xs font-medium text-slate-500">Tarbiyyat Management</p>
          <p className="mt-0.5 text-xs font-semibold text-emerald-800">
            {formatMonthLabel(dbState.activeMonthKey)} · Active
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 p-3" aria-label="Primary navigation">
          {sessionMode === 'KHADIM' &&
            activeKhadim?.status === 'APPROVED' &&
            khadimNavItems.map((item) => {
              const active = khadimTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setKhadimTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-50 text-emerald-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className={active ? 'text-emerald-800' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}

          {sessionMode === 'QAID' &&
            qaidNavItems.map((item) => {
              const active = qaidTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setQaidTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className={active ? 'text-blue-700' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums text-amber-800">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

          {(sessionMode === 'REGISTER' ||
            (sessionMode === 'KHADIM' && activeKhadim?.status !== 'APPROVED')) && (
            <button
              type="button"
              onClick={() => {
                setSessionMode('REGISTER');
                setMobileMenuOpen(false);
              }}
              className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium whitespace-nowrap ${
                sessionMode === 'REGISTER'
                  ? 'bg-emerald-50 text-emerald-900 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <UserPlus className="h-4 w-4 text-emerald-700" />
              <span>Khadim Sign-Up</span>
            </button>
          )}
        </nav>
      </div>

      {/* Sidebar Footer: Active Session & Reset Demo */}
      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-medium text-slate-500">Active Session</p>
          <p className="mt-0.5 text-xs font-bold text-slate-900 truncate">
            {sessionMode === 'QAID'
              ? `${qaidUser.fullName} (Qaid)`
              : sessionMode === 'REGISTER'
              ? 'Prospective Khadim'
              : activeKhadim?.fullName || 'Khadim'}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {sessionMode === 'QAID'
              ? 'Administrator'
              : sessionMode === 'REGISTER'
              ? 'New Registration'
              : activeKhadim?.status === 'APPROVED'
              ? activeKhadim.area || 'Approved Khadim'
              : `Status: ${activeKhadim?.status || 'PENDING'}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-semibold text-slate-700">
              {breadcrumbLabel}
            </span>
          </div>

          {/* Right: Prototype Role Switcher + Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSessionMode('KHADIM')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sessionMode === 'KHADIM'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Khadim View
              </button>
              <button
                type="button"
                onClick={() => setSessionMode('QAID')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sessionMode === 'QAID'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Qaid View{pendingCount > 0 ? ` (${pendingCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setSessionMode('REGISTER')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sessionMode === 'REGISTER'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>

            {sessionMode === 'KHADIM' && (
              <select
                aria-label="Impersonate Khadim account"
                value={activeKhadim?.id || ''}
                onChange={(e) => setSelectedKhadimId(e.target.value)}
                className="h-9 max-w-[165px] sm:max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-emerald-700 focus:outline-none"
              >
                {khadimUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                    {u.status === 'PENDING'
                      ? ' (Pending)'
                      : u.status === 'REJECTED'
                      ? ' (Rejected)'
                      : ''}
                  </option>
                ))}
              </select>
            )}

            {/* Mobile compact role switcher */}
            <select
              aria-label="Switch view mode"
              value={sessionMode}
              onChange={(e) => setSessionMode(e.target.value as SessionMode)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 md:hidden"
            >
              <option value="KHADIM">Khadim</option>
              <option value="QAID">Qaid ({pendingCount})</option>
              <option value="REGISTER">Register</option>
            </select>

            {sessionMode === 'KHADIM' && activeKhadim?.status === 'APPROVED' && (
              <button
                type="button"
                onClick={() => {
                  setEditingLog(null);
                  setActivityModalOpen(true);
                }}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log Activity</span>
              </button>
            )}

            {sessionMode === 'QAID' && (
              <button
                type="button"
                onClick={() => {
                  setDiscretionaryDefaultTier('DISCRETIONARY_100');
                  setDiscretionaryTargetUserId(undefined);
                  setDiscretionaryModalOpen(true);
                }}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Award 100 pts</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-6 lg:p-8">
          {sessionMode === 'REGISTER' && (
            <RegistrationView
              onRegister={handleRegister}
              onSwitchToQaid={() => {
                setSessionMode('QAID');
                setQaidTab('approvals');
              }}
            />
          )}

          {sessionMode === 'KHADIM' && activeKhadim && activeKhadim.status !== 'APPROVED' && (
            <PendingApprovalScreen
              user={activeKhadim}
              onSwitchToQaid={() => {
                setSessionMode('QAID');
                setQaidTab('approvals');
              }}
              onSelectAnotherUser={() => {
                if (approvedKhuddam[0]) {
                  setSelectedKhadimId(approvedKhuddam[0].id);
                  setKhadimTab('dashboard');
                }
              }}
            />
          )}

          {sessionMode === 'KHADIM' && activeKhadim && activeKhadim.status === 'APPROVED' && (
            <>
              {khadimTab === 'dashboard' && (
                <KhadimDashboardView
                  state={dbState}
                  currentUser={activeKhadim}
                  todayDate={TODAY_DATE}
                  onQuickLog={handleQuickLog}
                  onOpenFullLogger={() => {
                    setEditingLog(null);
                    setActivityModalOpen(true);
                  }}
                  onNavigateTab={(tab) => setKhadimTab(tab)}
                />
              )}

              {khadimTab === 'history' && (
                <ActivityHistoryView
                  state={dbState}
                  currentUser={activeKhadim}
                  onOpenLogger={() => {
                    setEditingLog(null);
                    setActivityModalOpen(true);
                  }}
                  onEditLog={(log) => {
                    setEditingLog(log);
                    setActivityModalOpen(true);
                  }}
                  onDeleteLog={handleDeleteActivity}
                />
              )}

              {khadimTab === 'leaderboards' && (
                <LeaderboardsView
                  state={dbState}
                  viewerRole="KHADIM"
                  currentUserId={activeKhadim.id}
                />
              )}

              {khadimTab === 'awards' && (
                <AwardsLedgerView state={dbState} viewerRole="KHADIM" />
              )}
            </>
          )}

          {sessionMode === 'QAID' && (
            <>
              {qaidTab === 'overview' && (
                <QaidOverviewView
                  state={dbState}
                  onNavigateQaidTab={(tab) => setQaidTab(tab)}
                  onOpenDiscretionary={() => {
                    setDiscretionaryDefaultTier('DISCRETIONARY_100');
                    setDiscretionaryTargetUserId(undefined);
                    setDiscretionaryModalOpen(true);
                  }}
                  onOpenRecognition={() => {
                    setRecognitionTargetUserId(undefined);
                    setRecognitionModalOpen(true);
                  }}
                />
              )}

              {qaidTab === 'approvals' && (
                <ApprovalsDirectoryView
                  state={dbState}
                  onApproveUser={handleApproveUser}
                  onRejectUser={handleRejectUser}
                  onRecogniseUser={(uid) => {
                    setRecognitionTargetUserId(uid);
                    setRecognitionModalOpen(true);
                  }}
                  onAwardDiscretionaryUser={(uid) => {
                    setDiscretionaryDefaultTier('DISCRETIONARY_100');
                    setDiscretionaryTargetUserId(uid);
                    setDiscretionaryModalOpen(true);
                  }}
                />
              )}

              {qaidTab === 'winners' && (
                <LeaderboardsView
                  state={dbState}
                  viewerRole="QAID"
                  initialSubTab="historical"
                  onFinaliseMonth={handleFinaliseMonth}
                />
              )}

              {qaidTab === 'awards' && (
                <AwardsLedgerView
                  state={dbState}
                  viewerRole="QAID"
                  onOpenDiscretionaryModal={(tier) => {
                    setDiscretionaryDefaultTier(tier);
                    setDiscretionaryTargetUserId(undefined);
                    setDiscretionaryModalOpen(true);
                  }}
                  onOpenRecognitionModal={() => {
                    setRecognitionTargetUserId(undefined);
                    setRecognitionModalOpen(true);
                  }}
                />
              )}

              {qaidTab === 'audit' && <AuditLogView state={dbState} />}
            </>
          )}
        </main>
      </div>

      {/* Activity Logger / Editor Modal */}
      {activeKhadim && (
        <ActivityModal
          open={activityModalOpen}
          state={dbState}
          actor={activeKhadim}
          targetUserId={activeKhadim.id}
          editingLog={editingLog}
          defaultDate={TODAY_DATE}
          onClose={() => {
            setActivityModalOpen(false);
            setEditingLog(null);
          }}
          onSubmit={handleSaveActivityModal}
        />
      )}

      {/* Qaid Discretionary Award Modal */}
      <DiscretionaryAwardModal
        open={discretionaryModalOpen}
        approvedKhuddam={approvedKhuddam}
        defaultUserId={discretionaryTargetUserId}
        defaultTier={discretionaryDefaultTier}
        defaultDate={TODAY_DATE}
        onClose={() => setDiscretionaryModalOpen(false)}
        onSubmit={handleAwardDiscretionary}
      />

      {/* Qaid Recognition Modal */}
      <RecognitionModal
        open={recognitionModalOpen}
        approvedKhuddam={approvedKhuddam}
        defaultUserId={recognitionTargetUserId}
        defaultDate={TODAY_DATE}
        onClose={() => setRecognitionModalOpen(false)}
        onSubmit={handleIssueRecognition}
      />

      {/* Reset Demo Data Confirmation Modal */}
      {resetConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="reset-dialog-title" className="text-base font-bold text-slate-900">
              Reset Demo Data?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              This will restore the initial MKA Rotherham sample dataset across September–December 2026 and clear any newly created registrations, logs, or awards in this browser.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
              >
                Restore Initial Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

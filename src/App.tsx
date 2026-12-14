import {
  Award,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityModal } from './components/ActivityModal';
import { AuthPortalView, PendingApprovalScreen } from './components/auth/RegistrationView';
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
import { createInitialSeedState } from './data/seedData';
import { dbService } from './services/dbService';
import { formatPoints } from './services/scoringEngine';
import { ActivityLog, DatabaseState, RecognitionCategory, User } from './types/tarbiyyat';

type KhadimTab = 'dashboard' | 'history' | 'leaderboards' | 'awards';
type QaidTab = 'overview' | 'approvals' | 'winners' | 'awards' | 'audit';

const AUTO_REFRESH_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatSyncTime(date: Date | null): string {
  if (!date) return 'Refresh';
  return `Synced ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export default function App() {
  const [dbState, setDbState] = useState<DatabaseState>(() => createInitialSeedState());
  const [authenticatedUser, setAuthenticatedUser] = useState<User | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() =>
    Boolean(dbService.getSessionUserId())
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const lastSyncedRef = useRef<number>(0);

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

  const todayDate = getTodayDate();

  // Keep live status updates (e.g. Qaid approval) merged onto signed-in user
  const currentUser = useMemo(() => {
    if (!authenticatedUser) return null;
    const live = dbState.users.find((u) => u.id === authenticatedUser.id);
    if (!live) return authenticatedUser;
    return {
      ...live,
      email: live.email || authenticatedUser.email,
      phone: live.phone ?? authenticatedUser.phone,
    };
  }, [authenticatedUser, dbState.users]);

  // Initialize Qaid bootstrap & restore saved session
  useEffect(() => {
    let active = true;
    const savedId = dbService.getSessionUserId();

    (async () => {
      try {
        await dbService.initBootstrap();
        if (savedId) {
          const restored = await dbService.loadCurrentUser(savedId);
          if (active) {
            if (restored) {
              setAuthenticatedUser(restored);
            } else {
              dbService.signOut();
            }
          }
        }
      } catch (err) {
        if (active) {
          pushToast(
            'error',
            'Connection Issue',
            err instanceof Error ? err.message : 'Unable to connect to shared database.'
          );
        }
      } finally {
        if (active) {
          setIsBootstrapping(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [pushToast]);

  const refreshNow = useCallback(
    async (silent = false) => {
      if (!authenticatedUser) return;
      setIsSyncing(true);
      try {
        const snapshot = await dbService.fetchSnapshot(
          authenticatedUser.role,
          authenticatedUser
        );
        setDbState(snapshot);
        const now = new Date();
        setLastSyncedAt(now);
        lastSyncedRef.current = now.getTime();
        if (!silent) {
          pushToast('info', 'Standings Refreshed', 'Latest registrations and leaderboard scores loaded.');
        }
      } catch (err) {
        if (!silent) {
          pushToast(
            'error',
            'Refresh Failed',
            err instanceof Error ? err.message : 'Could not fetch latest updates.'
          );
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [authenticatedUser, pushToast]
  );

  // Real-time Firestore sync + 30-minute periodic refresh cycle
  useEffect(() => {
    if (!authenticatedUser) return;

    const unsubscribe = dbService.subscribeToRealtime(
      authenticatedUser.role,
      authenticatedUser,
      (nextState) => {
        setDbState(nextState);
        const now = new Date();
        setLastSyncedAt(now);
        lastSyncedRef.current = now.getTime();
      },
      (err) => {
        pushToast('error', 'Sync Interrupted', err.message);
      }
    );

    let timerId: number | undefined;
    const scheduleNextRefresh = () => {
      timerId = window.setTimeout(() => {
        void refreshNow(true).finally(() => {
          scheduleNextRefresh();
        });
      }, AUTO_REFRESH_INTERVAL_MS);
    };
    scheduleNextRefresh();

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncedRef.current >= AUTO_REFRESH_INTERVAL_MS
      ) {
        void refreshNow(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      unsubscribe();
      if (timerId !== undefined) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authenticatedUser, pushToast, refreshNow]);

  const approvedKhuddam = useMemo(
    () =>
      dbState.users
        .filter((u) => u.role === 'KHADIM' && u.status === 'APPROVED')
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [dbState.users]
  );

  const pendingCount = useMemo(
    () => dbState.users.filter((u) => u.status === 'PENDING').length,
    [dbState.users]
  );

  // Auth Handlers
  const handleSignIn = async (email: string, password: string) => {
    const user = await dbService.authenticate(email, password);
    setAuthenticatedUser(user);
    if (user.role === 'QAID') {
      setQaidTab('overview');
    } else {
      setKhadimTab('dashboard');
    }
    const snapshot = await dbService.fetchSnapshot(user.role, user);
    setDbState(snapshot);
    const now = new Date();
    setLastSyncedAt(now);
    lastSyncedRef.current = now.getTime();
    pushToast('success', 'Signed In', `Welcome, ${user.fullName}.`);
  };

  const handleRegister = async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
  }) => {
    const user = await dbService.registerKhadim(payload);
    setAuthenticatedUser(user);
    const snapshot = await dbService.fetchSnapshot(user.role, user);
    setDbState(snapshot);
    const now = new Date();
    setLastSyncedAt(now);
    lastSyncedRef.current = now.getTime();
    pushToast(
      'success',
      'Registration Submitted',
      `${user.fullName} is now awaiting approval by the Qaid Majlis.`
    );
  };

  const handleSignOut = () => {
    dbService.signOut();
    setAuthenticatedUser(null);
    setDbState(createInitialSeedState());
    setLastSyncedAt(null);
    setMobileMenuOpen(false);
    setActivityModalOpen(false);
    setDiscretionaryModalOpen(false);
    setRecognitionModalOpen(false);
    pushToast('info', 'Signed Out', 'You have been signed out safely.');
  };

  // Activity Handlers (Approved Khadim)
  const handleQuickLog = async (activityCode: string) => {
    if (!currentUser || currentUser.role !== 'KHADIM' || isMutating) return;
    setIsMutating(true);
    try {
      const { log, warning } = await dbService.logActivity(currentUser, dbState, {
        userId: currentUser.id,
        activityCode,
        quantity: 1,
        activityDate: todayDate,
      });
      pushToast(
        warning ? 'warning' : 'success',
        `Logged +${formatPoints(log.totalPoints)} pts`,
        warning || `${log.activityLabel} recorded for ${todayDate}.`
      );
    } catch (err) {
      pushToast(
        'error',
        'Could not log activity',
        err instanceof Error ? err.message : 'Validation failed.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveActivityModal = async (payload: {
    activityCode: string;
    quantity: number;
    activityDate: string;
    notes?: string;
  }) => {
    if (!currentUser || currentUser.role !== 'KHADIM') return;
    try {
      if (editingLog) {
        const { warning } = await dbService.updateActivity(
          currentUser,
          dbState,
          editingLog,
          payload
        );
        setActivityModalOpen(false);
        setEditingLog(null);
        pushToast(
          warning ? 'warning' : 'success',
          'Activity Updated',
          warning || 'Point totals and standings have been recalculated.'
        );
      } else {
        const { log, warning } = await dbService.logActivity(currentUser, dbState, {
          userId: currentUser.id,
          ...payload,
        });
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

  const handleDeleteActivity = async (logId: string) => {
    if (!currentUser || currentUser.role !== 'KHADIM' || isMutating) return;
    const target = dbState.activityLogs.find((l) => l.id === logId);
    if (!target) return;
    setIsMutating(true);
    try {
      await dbService.deleteActivity(currentUser, dbState, target);
      pushToast('info', 'Activity Removed', 'Your monthly and cumulative totals have been updated.');
    } catch (err) {
      pushToast(
        'error',
        'Unable to remove entry',
        err instanceof Error ? err.message : 'Delete failed.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  // Qaid Handlers (Strict role check)
  const handleApproveUser = async (userId: string) => {
    if (!currentUser || currentUser.role !== 'QAID') return;
    const target = dbState.users.find((u) => u.id === userId);
    if (!target) return;
    try {
      await dbService.approveUser(currentUser, target);
      pushToast(
        'success',
        'Khadim Approved',
        `${target.fullName} is now active on the MKA Rotherham platform.`
      );
    } catch (err) {
      pushToast('error', 'Approval Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRejectUser = async (userId: string, note?: string) => {
    if (!currentUser || currentUser.role !== 'QAID') return;
    const target = dbState.users.find((u) => u.id === userId);
    if (!target) return;
    try {
      await dbService.rejectUser(currentUser, target, note);
      pushToast(
        'info',
        'Registration Rejected',
        `${target.fullName} has been moved out of the pending queue.`
      );
    } catch (err) {
      pushToast('error', 'Rejection Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleAwardDiscretionary = async (payload: {
    userId: string;
    tier: 'DISCRETIONARY_100' | 'DISCRETIONARY_20';
    reason: string;
    awardDate: string;
  }) => {
    if (!currentUser || currentUser.role !== 'QAID') return;
    try {
      const recipient = dbState.users.find((u) => u.id === payload.userId);
      const award = await dbService.awardDiscretionaryPoints(currentUser, dbState, payload);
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

  const handleIssueRecognition = async (payload: {
    userId: string;
    badgeCategory: RecognitionCategory;
    reason: string;
    awardDate: string;
  }) => {
    if (!currentUser || currentUser.role !== 'QAID') return;
    try {
      const recipient = dbState.users.find((u) => u.id === payload.userId);
      await dbService.issueRecognition(currentUser, dbState, payload);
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

  const handleFinaliseMonth = async (monthKey: string) => {
    if (!currentUser || currentUser.role !== 'QAID') return;
    try {
      await dbService.finaliseMonth(currentUser, monthKey);
      pushToast(
        'success',
        `${formatMonthLabel(monthKey)} Finalised`,
        'Gold, Silver, and Bronze medals have been recorded in the official Awards Ledger.'
      );
    } catch (err) {
      pushToast('error', 'Finalisation Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  if (isBootstrapping) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="font-display text-lg font-bold text-slate-900">MKA Rotherham</p>
          <p className="mt-1 text-xs text-slate-500">Connecting to Tarbiyyat Platform...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated view: Sign In / Registration Portal (Qaid view completely hidden)
  if (!currentUser) {
    return (
      <>
        <AuthPortalView
          activeMonthKey={dbState.activeMonthKey}
          onSignIn={handleSignIn}
          onRegister={handleRegister}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const isQaid = currentUser.role === 'QAID';
  const isApprovedKhadim = currentUser.role === 'KHADIM' && currentUser.status === 'APPROVED';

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
    if (isQaid) {
      const found = qaidNavItems.find((n) => n.id === qaidTab);
      return `Qaid / ${found?.label || 'Overview'}`;
    }
    if (!isApprovedKhadim) {
      return `Account / ${currentUser.fullName}`;
    }
    const found = khadimNavItems.find((n) => n.id === khadimTab);
    return `Tarbiyyat / ${found?.label || 'Dashboard'}`;
  })();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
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

        <div className="border-b border-slate-100 px-5 py-3">
          <p className="text-xs font-medium text-slate-500">Tarbiyyat Management</p>
          <p className="mt-0.5 text-xs font-semibold text-emerald-800">
            {formatMonthLabel(dbState.activeMonthKey)} · Active
          </p>
        </div>

        <nav className="space-y-1 p-3" aria-label="Primary navigation">
          {isApprovedKhadim &&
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

          {isQaid &&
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
        </nav>
      </div>

      {/* Sidebar Footer: Signed-in User & Sign Out */}
      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-medium text-slate-500">
            {isQaid ? 'Qaid Majlis Rotherham' : 'Signed In Member'}
          </p>
          <p className="mt-0.5 text-xs font-bold text-slate-900 truncate">
            {currentUser.fullName}
          </p>
          <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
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

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void refreshNow(false)}
              title="Sync latest registrations & standings (auto-updates live and every 30 mins)"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline tabular-nums">
                {isSyncing ? 'Syncing...' : formatSyncTime(lastSyncedAt)}
              </span>
            </button>

            {isApprovedKhadim && (
              <button
                type="button"
                onClick={() => {
                  setEditingLog(null);
                  setActivityModalOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log Activity</span>
              </button>
            )}

            {isQaid && (
              <button
                type="button"
                onClick={() => {
                  setDiscretionaryDefaultTier('DISCRETIONARY_100');
                  setDiscretionaryTargetUserId(undefined);
                  setDiscretionaryModalOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Award 100 pts</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-6 lg:p-8">
          {!isQaid && !isApprovedKhadim && (
            <PendingApprovalScreen user={currentUser} onSignOut={handleSignOut} />
          )}

          {isApprovedKhadim && (
            <>
              {khadimTab === 'dashboard' && (
                <KhadimDashboardView
                  state={dbState}
                  currentUser={currentUser}
                  todayDate={todayDate}
                  isBusy={isMutating}
                  onQuickLog={(code) => void handleQuickLog(code)}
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
                  currentUser={currentUser}
                  onOpenLogger={() => {
                    setEditingLog(null);
                    setActivityModalOpen(true);
                  }}
                  onEditLog={(log) => {
                    setEditingLog(log);
                    setActivityModalOpen(true);
                  }}
                  onDeleteLog={(logId) => void handleDeleteActivity(logId)}
                />
              )}

              {khadimTab === 'leaderboards' && (
                <LeaderboardsView
                  state={dbState}
                  viewerRole="KHADIM"
                  currentUserId={currentUser.id}
                />
              )}

              {khadimTab === 'awards' && (
                <AwardsLedgerView state={dbState} viewerRole="KHADIM" />
              )}
            </>
          )}

          {isQaid && (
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

      {/* Activity Logger / Editor Modal (Approved Khadim only) */}
      {isApprovedKhadim && (
        <ActivityModal
          open={activityModalOpen}
          state={dbState}
          actor={currentUser}
          targetUserId={currentUser.id}
          editingLog={editingLog}
          defaultDate={todayDate}
          onClose={() => {
            setActivityModalOpen(false);
            setEditingLog(null);
          }}
          onSubmit={handleSaveActivityModal}
        />
      )}

      {/* Qaid Discretionary Award Modal (Qaid only) */}
      {isQaid && (
        <DiscretionaryAwardModal
          open={discretionaryModalOpen}
          approvedKhuddam={approvedKhuddam}
          defaultUserId={discretionaryTargetUserId}
          defaultTier={discretionaryDefaultTier}
          defaultDate={todayDate}
          onClose={() => setDiscretionaryModalOpen(false)}
          onSubmit={handleAwardDiscretionary}
        />
      )}

      {/* Qaid Recognition Modal (Qaid only) */}
      {isQaid && (
        <RecognitionModal
          open={recognitionModalOpen}
          approvedKhuddam={approvedKhuddam}
          defaultUserId={recognitionTargetUserId}
          defaultDate={todayDate}
          onClose={() => setRecognitionModalOpen(false)}
          onSubmit={handleIssueRecognition}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

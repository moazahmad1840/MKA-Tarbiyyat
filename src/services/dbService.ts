import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import { formatMonthLabel, RULE_BY_CODE } from '../data/rules';
import { ACTIVE_MONTH_KEY } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ActivityLog,
  AuditLogEntry,
  DatabaseState,
  DiscretionaryAward,
  MonthlyStandingSnapshot,
  RecognitionCategory,
  User,
  UserRole,
} from '../types/tarbiyyat';
import { computeMonthlyRankings, roundHalf, validateActivityEntry } from './scoringEngine';

const SESSION_KEY = 'mka_rotherham_session_v2';
const QAID_USER_ID = 'usr_qaid_01';
const QAID_EMAIL = 'qaid.rotherham@khuddam.co.uk';
const QAID_PASSWORD_HASH = '1b3bac24e64ca1'; // Qiadat@2026

export function hashPassword(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function emailToAccountId(email: string): string {
  const normalized = email
    .trim()
    .toLowerCase()
    .replace(/@/g, '_at_')
    .replace(/\./g, '_dot_')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const safe = normalized.length >= 3 ? normalized : `acc_${normalized}`;
  return safe.slice(0, 120);
}

function toValidUsername(email: string): string {
  const raw = email
    .trim()
    .toLowerCase()
    .split('@')[0]
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (raw.length >= 3) return raw.slice(0, 40);
  return `khd_${raw || 'usr'}`.slice(0, 40);
}

interface FirestoreUserDoc {
  id: string;
  fullName: string;
  username: string;
  role: UserRole;
  status: User['status'];
  area?: string;
  rejectionNote?: string;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

interface FirestoreAccountDoc {
  id: string;
  userId: string;
  email: string;
  phone?: string;
  passwordHash: string;
  createdAt: string;
}

interface FirestoreStandingDoc {
  id: string;
  monthKey: string;
  status: 'ACTIVE' | 'CLOSED';
  finalisedAt?: string;
}

function buildUserDocPayload(u: FirestoreUserDoc): FirestoreUserDoc {
  const docData: FirestoreUserDoc = {
    id: u.id,
    fullName: u.fullName,
    username: u.username,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
  };
  if (u.area) docData.area = u.area;
  if (u.rejectionNote) docData.rejectionNote = u.rejectionNote;
  if (u.approvedBy) docData.approvedBy = u.approvedBy;
  if (u.approvedAt) docData.approvedAt = u.approvedAt;
  return docData;
}

function mapUserProfile(
  profile: FirestoreUserDoc,
  account?: FirestoreAccountDoc,
  fallbackSelf?: User | null
): User {
  const selfMatch = fallbackSelf && fallbackSelf.id === profile.id ? fallbackSelf : undefined;
  return {
    id: profile.id,
    fullName: profile.fullName,
    username: profile.username,
    role: profile.role,
    status: profile.status,
    area: profile.area,
    rejectionNote: profile.rejectionNote,
    createdAt: profile.createdAt,
    approvedBy: profile.approvedBy,
    approvedAt: profile.approvedAt,
    email: account?.email ?? selfMatch?.email ?? '',
    phone: account?.phone ?? selfMatch?.phone,
  };
}

function mapStanding(s: FirestoreStandingDoc): MonthlyStandingSnapshot {
  return {
    id: s.id,
    monthKey: s.monthKey,
    status: s.status,
    finalisedAt: s.finalisedAt,
    rankings: [],
  };
}

function createAuditEntry(
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): AuditLogEntry {
  return {
    ...entry,
    id: makeId('aud'),
    timestamp: new Date().toISOString(),
  };
}

let bootstrapPromise: Promise<void> | null = null;

async function ensureQaidBootstrapped(): Promise<void> {
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    const qaidAccountId = emailToAccountId(QAID_EMAIL);
    const standingId = `std_${ACTIVE_MONTH_KEY.replace('-', '_')}`;

    const qaidProfileRef = doc(db, 'users', QAID_USER_ID);
    const qaidAccountRef = doc(db, 'user_accounts', qaidAccountId);
    const standingRef = doc(db, 'monthly_standings', standingId);

    try {
      const [profileSnap, accountSnap, standingSnap] = await Promise.all([
        getDoc(qaidProfileRef),
        getDoc(qaidAccountRef),
        getDoc(standingRef),
      ]);

      if (profileSnap.exists() && accountSnap.exists() && standingSnap.exists()) {
        return;
      }

      const batch = writeBatch(db);
      const createdAt = '2026-12-01T09:00:00Z';

      if (!profileSnap.exists()) {
        batch.set(
          qaidProfileRef,
          buildUserDocPayload({
            id: QAID_USER_ID,
            fullName: 'Ihtisham Umair',
            username: 'iumair',
            role: 'QAID',
            status: 'APPROVED',
            area: 'Rotherham',
            createdAt,
            approvedBy: 'SYSTEM',
            approvedAt: createdAt,
          })
        );
      }

      if (!accountSnap.exists()) {
        batch.set(qaidAccountRef, {
          id: qaidAccountId,
          userId: QAID_USER_ID,
          email: QAID_EMAIL,
          passwordHash: QAID_PASSWORD_HASH,
          createdAt,
        });
      }

      if (!standingSnap.exists()) {
        batch.set(standingRef, {
          id: standingId,
          monthKey: ACTIVE_MONTH_KEY,
          status: 'ACTIVE',
        });
      }

      await batch.commit();
    } catch (err) {
      bootstrapPromise = null;
      handleFirestoreError(err, OperationType.WRITE, 'users/usr_qaid_01');
    }
  })();

  return bootstrapPromise;
}

export const dbService = {
  getSessionUserId(): string | null {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  },

  setSessionUserId(userId: string | null): void {
    try {
      if (userId) {
        localStorage.setItem(SESSION_KEY, userId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore browser storage errors
    }
  },

  async initBootstrap(): Promise<void> {
    await ensureQaidBootstrapped();
  },

  async loadCurrentUser(userId: string): Promise<User | null> {
    await ensureQaidBootstrapped();

    let userSnap;
    try {
      userSnap = await getDoc(doc(db, 'users', userId));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${userId}`);
    }

    if (!userSnap.exists()) return null;

    const profile = userSnap.data() as FirestoreUserDoc;
    let account: FirestoreAccountDoc | undefined;
    try {
      const acctQuery = query(
        collection(db, 'user_accounts'),
        where('userId', '==', userId),
        limit(1)
      );
      const acctSnap = await getDocs(acctQuery);
      account = acctSnap.empty
        ? undefined
        : (acctSnap.docs[0].data() as FirestoreAccountDoc);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'user_accounts');
    }

    return mapUserProfile(profile, account);
  },

  async authenticate(email: string, password: string): Promise<User> {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      throw new Error('Please enter both your email address and password.');
    }

    await ensureQaidBootstrapped();

    const accountId = emailToAccountId(trimmedEmail);
    let accountSnap;
    try {
      accountSnap = await getDoc(doc(db, 'user_accounts', accountId));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `user_accounts/${accountId}`);
    }

    if (!accountSnap.exists()) {
      throw new Error('Invalid email address or password.');
    }

    const account = accountSnap.data() as FirestoreAccountDoc;
    if (!account.passwordHash || account.passwordHash !== hashPassword(password)) {
      throw new Error('Invalid email address or password.');
    }

    let profileSnap;
    try {
      profileSnap = await getDoc(doc(db, 'users', account.userId));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${account.userId}`);
    }

    if (!profileSnap.exists()) {
      throw new Error('Member profile could not be found.');
    }

    const user = mapUserProfile(profileSnap.data() as FirestoreUserDoc, account);
    this.setSessionUserId(user.id);
    return user;
  },

  signOut(): void {
    this.setSessionUserId(null);
  },

  async registerKhadim(input: {
    fullName: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
  }): Promise<User> {
    const trimmedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.fullName.trim();

    if (!trimmedName || trimmedName.length < 2) {
      throw new Error('Full Name must be at least 2 characters.');
    }
    if (!trimmedEmail || !trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      throw new Error('Please enter a valid email address.');
    }
    if (!input.password || input.password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }

    await ensureQaidBootstrapped();

    const accountId = emailToAccountId(trimmedEmail);
    let existingAcct;
    try {
      existingAcct = await getDoc(doc(db, 'user_accounts', accountId));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `user_accounts/${accountId}`);
    }

    if (existingAcct.exists()) {
      throw new Error('An account with this email address already exists.');
    }

    const now = new Date().toISOString();
    const userId = makeId('usr');
    const area = input.area?.trim() || 'Rotherham';
    const phone = input.phone?.trim() || undefined;

    const userDoc = buildUserDocPayload({
      id: userId,
      fullName: trimmedName,
      username: toValidUsername(trimmedEmail),
      role: 'KHADIM',
      status: 'PENDING',
      area,
      createdAt: now,
    });

    const accountDoc: FirestoreAccountDoc = {
      id: accountId,
      userId,
      email: trimmedEmail,
      passwordHash: hashPassword(input.password),
      createdAt: now,
    };
    if (phone) accountDoc.phone = phone;

    const auditDoc = createAuditEntry({
      actorId: userId,
      actorRole: 'KHADIM',
      action: 'REGISTER_USER',
      targetId: userId,
      summary: `New Khadim registration submitted by ${trimmedName} (${area}) — awaiting Qaid approval.`,
    });

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', userId), userDoc);
      batch.set(doc(db, 'user_accounts', accountId), accountDoc);
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
    }

    const createdUser = mapUserProfile(userDoc, accountDoc);
    this.setSessionUserId(createdUser.id);
    return createdUser;
  },

  async fetchSnapshot(
    viewerRole: UserRole,
    selfUser?: User | null
  ): Promise<DatabaseState> {
    await ensureQaidBootstrapped();

    try {
      const usersQuery = query(collection(db, 'users'), limit(300));
      const logsQuery = query(
        collection(db, 'activity_logs'),
        orderBy('createdAt', 'desc'),
        limit(1000)
      );
      const awardsQuery = query(
        collection(db, 'discretionary_awards'),
        orderBy('createdAt', 'desc'),
        limit(500)
      );
      const standingsQuery = query(collection(db, 'monthly_standings'), limit(60));

      const basePromises = [
        getDocs(usersQuery),
        getDocs(logsQuery),
        getDocs(awardsQuery),
        getDocs(standingsQuery),
      ] as const;

      const [usersSnap, logsSnap, awardsSnap, standingsSnap] = await Promise.all(basePromises);

      const accountByUserId: Record<string, FirestoreAccountDoc> = {};
      let auditLogs: AuditLogEntry[] = [];

      if (viewerRole === 'QAID') {
        const [acctsSnap, auditsSnap] = await Promise.all([
          getDocs(query(collection(db, 'user_accounts'), limit(300))),
          getDocs(query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(200))),
        ]);
        acctsSnap.forEach((d) => {
          const data = d.data() as FirestoreAccountDoc;
          accountByUserId[data.userId] = data;
        });
        auditLogs = auditsSnap.docs.map((d) => d.data() as AuditLogEntry);
      }

      const users = usersSnap.docs.map((d) => {
        const profile = d.data() as FirestoreUserDoc;
        return mapUserProfile(profile, accountByUserId[profile.id], selfUser);
      });

      const activityLogs = logsSnap.docs.map((d) => d.data() as ActivityLog);
      const discretionaryAwards = awardsSnap.docs.map((d) => d.data() as DiscretionaryAward);
      const monthlyStandings = standingsSnap.docs.map((d) =>
        mapStanding(d.data() as FirestoreStandingDoc)
      );

      return {
        activeMonthKey: ACTIVE_MONTH_KEY,
        users,
        activityLogs,
        discretionaryAwards,
        monthlyStandings:
          monthlyStandings.length > 0
            ? monthlyStandings
            : [
                {
                  id: `std_${ACTIVE_MONTH_KEY.replace('-', '_')}`,
                  monthKey: ACTIVE_MONTH_KEY,
                  status: 'ACTIVE',
                  rankings: [],
                },
              ],
        auditLogs,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'tarbiyyat_snapshot');
    }
  },

  subscribeToRealtime(
    viewerRole: UserRole,
    selfUser: User | null,
    onUpdate: (state: DatabaseState) => void,
    onError: (err: Error) => void
  ): Unsubscribe {
    let rawProfiles: FirestoreUserDoc[] = [];
    let accountByUserId: Record<string, FirestoreAccountDoc> = {};
    let activityLogs: ActivityLog[] = [];
    let discretionaryAwards: DiscretionaryAward[] = [];
    let monthlyStandings: MonthlyStandingSnapshot[] = [
      {
        id: `std_${ACTIVE_MONTH_KEY.replace('-', '_')}`,
        monthKey: ACTIVE_MONTH_KEY,
        status: 'ACTIVE',
        rankings: [],
      },
    ];
    let auditLogs: AuditLogEntry[] = [];

    const requiredReady = {
      users: false,
      logs: false,
      awards: false,
      standings: false,
    };

    const emitIfReady = () => {
      if (
        !requiredReady.users ||
        !requiredReady.logs ||
        !requiredReady.awards ||
        !requiredReady.standings
      ) {
        return;
      }

      const users = rawProfiles.map((p) =>
        mapUserProfile(p, accountByUserId[p.id], selfUser)
      );

      onUpdate({
        activeMonthKey: ACTIVE_MONTH_KEY,
        users,
        activityLogs,
        discretionaryAwards,
        monthlyStandings,
        auditLogs,
      });
    };

    const unsubscribers: Unsubscribe[] = [];

    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'users'), limit(300)),
        (snap) => {
          rawProfiles = snap.docs.map((d) => d.data() as FirestoreUserDoc);
          requiredReady.users = true;
          emitIfReady();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'users');
          } catch (mapped) {
            onError(mapped instanceof Error ? mapped : new Error('Sync failed'));
          }
        }
      )
    );

    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(1000)),
        (snap) => {
          activityLogs = snap.docs.map((d) => d.data() as ActivityLog);
          requiredReady.logs = true;
          emitIfReady();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'activity_logs');
          } catch (mapped) {
            onError(mapped instanceof Error ? mapped : new Error('Sync failed'));
          }
        }
      )
    );

    unsubscribers.push(
      onSnapshot(
        query(
          collection(db, 'discretionary_awards'),
          orderBy('createdAt', 'desc'),
          limit(500)
        ),
        (snap) => {
          discretionaryAwards = snap.docs.map((d) => d.data() as DiscretionaryAward);
          requiredReady.awards = true;
          emitIfReady();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'discretionary_awards');
          } catch (mapped) {
            onError(mapped instanceof Error ? mapped : new Error('Sync failed'));
          }
        }
      )
    );

    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'monthly_standings'), limit(60)),
        (snap) => {
          if (!snap.empty) {
            monthlyStandings = snap.docs.map((d) =>
              mapStanding(d.data() as FirestoreStandingDoc)
            );
          }
          requiredReady.standings = true;
          emitIfReady();
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'monthly_standings');
          } catch (mapped) {
            onError(mapped instanceof Error ? mapped : new Error('Sync failed'));
          }
        }
      )
    );

    if (viewerRole === 'QAID') {
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'user_accounts'), limit(300)),
          (snap) => {
            const nextAccounts: Record<string, FirestoreAccountDoc> = {};
            snap.forEach((d) => {
              const data = d.data() as FirestoreAccountDoc;
              nextAccounts[data.userId] = data;
            });
            accountByUserId = nextAccounts;
            emitIfReady();
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, 'user_accounts');
            } catch (mapped) {
              onError(mapped instanceof Error ? mapped : new Error('Sync failed'));
            }
          }
        )
      );

      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(200)),
          (snap) => {
            auditLogs = snap.docs.map((d) => d.data() as AuditLogEntry);
            emitIfReady();
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, 'audit_logs');
            } catch (mapped) {
              onError(mapped instanceof Error ? mapped : new Error('Sync failed'));
            }
          }
        )
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  },

  async approveUser(actor: User, targetUser: User): Promise<void> {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can approve Khadim registrations.');
    }

    const now = new Date().toISOString();
    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'APPROVE_USER',
      targetId: targetUser.id,
      summary: `Approved Khadim registration for ${targetUser.fullName} (${targetUser.area || 'Rotherham'}).`,
    });

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', targetUser.id), {
        status: 'APPROVED',
        approvedBy: actor.id,
        approvedAt: now,
        rejectionNote: deleteField(),
      });
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.id}`);
    }
  },

  async rejectUser(actor: User, targetUser: User, note?: string): Promise<void> {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can reject Khadim registrations.');
    }

    const cleanNote = note?.trim() || 'Registration declined by Qaid.';
    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'REJECT_USER',
      targetId: targetUser.id,
      summary: `Rejected registration for ${targetUser.fullName}${note?.trim() ? ` (${note.trim()})` : ''}.`,
    });

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', targetUser.id), {
        status: 'REJECTED',
        rejectionNote: cleanNote,
      });
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.id}`);
    }
  },

  async logActivity(
    actor: User,
    currentState: DatabaseState,
    input: {
      userId: string;
      activityCode: string;
      quantity: number;
      activityDate: string;
      notes?: string;
    }
  ): Promise<{ log: ActivityLog; warning?: string }> {
    if (actor.status !== 'APPROVED') {
      throw new Error('403 Forbidden: Your account must be approved by the Qaid before logging activities.');
    }
    if (actor.role !== 'QAID' && actor.id !== input.userId) {
      throw new Error('403 Forbidden: Khuddam can only log activities for their own account.');
    }

    // Fetch latest logs for this user so concurrent tabs/devices stay consistent
    let latestUserLogs: ActivityLog[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, 'activity_logs'), where('userId', '==', input.userId), limit(500))
      );
      latestUserLogs = snap.docs.map((d) => d.data() as ActivityLog);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'activity_logs');
    }

    const validationState: DatabaseState = {
      ...currentState,
      activityLogs: latestUserLogs,
    };

    const validation = validateActivityEntry({
      state: validationState,
      actor,
      userId: input.userId,
      activityCode: input.activityCode,
      quantity: input.quantity,
      activityDate: input.activityDate,
    });

    if (!validation.valid) {
      throw new Error(validation.error || 'Activity validation failed.');
    }

    const rule = RULE_BY_CODE[input.activityCode];
    const qty = rule.allowQuantity ? input.quantity : 1;
    const totalPoints = roundHalf(rule.points * qty);
    const cleanNotes = input.notes?.trim() || undefined;

    const newLog: ActivityLog = {
      id: makeId('act'),
      userId: input.userId,
      category: rule.category,
      activityCode: rule.code,
      activityLabel: `${rule.name} (${rule.variant})`,
      quantity: qty,
      unitPoints: rule.points,
      totalPoints,
      activityDate: input.activityDate,
      monthKey: input.activityDate.slice(0, 7),
      createdAt: new Date().toISOString(),
    };
    if (cleanNotes) newLog.notes = cleanNotes;

    const subject = currentState.users.find((u) => u.id === input.userId);
    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'LOG_ACTIVITY',
      targetId: newLog.id,
      summary: `${subject?.fullName || actor.fullName} logged +${totalPoints} pts for ${newLog.activityLabel} (${newLog.activityDate}).`,
    });

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'activity_logs', newLog.id), newLog);
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `activity_logs/${newLog.id}`);
    }

    return { log: newLog, warning: validation.warning };
  },

  async updateActivity(
    actor: User,
    currentState: DatabaseState,
    existing: ActivityLog,
    updates: {
      activityCode: string;
      quantity: number;
      activityDate: string;
      notes?: string;
    }
  ): Promise<{ warning?: string }> {
    if (actor.role !== 'QAID' && existing.userId !== actor.id) {
      throw new Error('403 Forbidden: You can only edit your own activity entries.');
    }
    if (actor.role !== 'QAID' && existing.monthKey !== currentState.activeMonthKey) {
      throw new Error('403 Forbidden: Past competition months are closed and cannot be edited.');
    }

    let latestUserLogs: ActivityLog[] = [];
    try {
      const snap = await getDocs(
        query(
          collection(db, 'activity_logs'),
          where('userId', '==', existing.userId),
          limit(500)
        )
      );
      latestUserLogs = snap.docs.map((d) => d.data() as ActivityLog);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'activity_logs');
    }

    const validationState: DatabaseState = {
      ...currentState,
      activityLogs: latestUserLogs,
    };

    const validation = validateActivityEntry({
      state: validationState,
      actor,
      userId: existing.userId,
      activityCode: updates.activityCode,
      quantity: updates.quantity,
      activityDate: updates.activityDate,
      editingLogId: existing.id,
    });

    if (!validation.valid) {
      throw new Error(validation.error || 'Activity update validation failed.');
    }

    const rule = RULE_BY_CODE[updates.activityCode];
    const qty = rule.allowQuantity ? updates.quantity : 1;
    const totalPoints = roundHalf(rule.points * qty);
    const activityLabel = `${rule.name} (${rule.variant})`;
    const cleanNotes = updates.notes?.trim() || undefined;

    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'UPDATE_ACTIVITY',
      targetId: existing.id,
      summary: `${actor.fullName} updated ${activityLabel} to +${totalPoints} pts (${updates.activityDate}).`,
    });

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'activity_logs', existing.id), {
        category: rule.category,
        activityCode: rule.code,
        activityLabel,
        quantity: qty,
        unitPoints: rule.points,
        totalPoints,
        activityDate: updates.activityDate,
        monthKey: updates.activityDate.slice(0, 7),
        notes: cleanNotes ? cleanNotes : deleteField(),
      });
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `activity_logs/${existing.id}`);
    }

    return { warning: validation.warning };
  },

  async deleteActivity(
    actor: User,
    currentState: DatabaseState,
    existing: ActivityLog
  ): Promise<void> {
    if (actor.role !== 'QAID' && existing.userId !== actor.id) {
      throw new Error('403 Forbidden: You can only delete your own activity entries.');
    }
    if (actor.role !== 'QAID' && existing.monthKey !== currentState.activeMonthKey) {
      throw new Error('403 Forbidden: Past competition months are closed and cannot be deleted.');
    }

    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'DELETE_ACTIVITY',
      targetId: existing.id,
      summary: `${actor.fullName} removed ${existing.activityLabel} (-${existing.totalPoints} pts) on ${existing.activityDate}.`,
    });

    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'activity_logs', existing.id));
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `activity_logs/${existing.id}`);
    }
  },

  async awardDiscretionaryPoints(
    actor: User,
    currentState: DatabaseState,
    input: {
      userId: string;
      tier: 'DISCRETIONARY_100' | 'DISCRETIONARY_20';
      reason: string;
      awardDate: string;
    }
  ): Promise<DiscretionaryAward> {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can award discretionary points.');
    }

    const recipient = currentState.users.find(
      (u) => u.id === input.userId && u.role === 'KHADIM' && u.status === 'APPROVED'
    );
    if (!recipient) {
      throw new Error('Please select an approved Khadim as the recipient.');
    }

    const reason = input.reason.trim();
    if (reason.length < 10) {
      throw new Error('Please enter a citation / reason of at least 10 characters.');
    }
    if (!input.awardDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.awardDate)) {
      throw new Error('Please select a valid award date.');
    }

    const points = input.tier === 'DISCRETIONARY_100' ? 100 : 20;
    const newAward: DiscretionaryAward = {
      id: makeId('awd'),
      userId: recipient.id,
      awardType: input.tier,
      badgeCategory: null,
      points,
      reason,
      awardDate: input.awardDate,
      monthKey: input.awardDate.slice(0, 7),
      awardedBy: actor.id,
      createdAt: new Date().toISOString(),
    };

    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: 'QAID',
      action:
        input.tier === 'DISCRETIONARY_100'
          ? 'AWARD_DISCRETIONARY_100'
          : 'AWARD_DISCRETIONARY_20',
      targetId: recipient.id,
      summary: `Awarded ${points} discretionary points to ${recipient.fullName} (${formatMonthLabel(newAward.monthKey)}): "${reason}"`,
    });

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'discretionary_awards', newAward.id), newAward);
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `discretionary_awards/${newAward.id}`);
    }

    return newAward;
  },

  async issueRecognition(
    actor: User,
    currentState: DatabaseState,
    input: {
      userId: string;
      badgeCategory: RecognitionCategory;
      reason: string;
      awardDate: string;
    }
  ): Promise<DiscretionaryAward> {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can issue participation recognitions.');
    }

    const recipient = currentState.users.find(
      (u) => u.id === input.userId && u.role === 'KHADIM' && u.status === 'APPROVED'
    );
    if (!recipient) {
      throw new Error('Please select an approved Khadim to recognise.');
    }

    const reason = input.reason.trim();
    if (reason.length < 5) {
      throw new Error('Please provide a brief recognition note or citation.');
    }

    const newRecognition: DiscretionaryAward = {
      id: makeId('awd'),
      userId: recipient.id,
      awardType: 'RECOGNITION',
      badgeCategory: input.badgeCategory,
      points: 0,
      reason,
      awardDate: input.awardDate,
      monthKey: input.awardDate.slice(0, 7),
      awardedBy: actor.id,
      createdAt: new Date().toISOString(),
    };

    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'ISSUE_RECOGNITION',
      targetId: recipient.id,
      summary: `Issued "${input.badgeCategory}" recognition to ${recipient.fullName}: "${reason}"`,
    });

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'discretionary_awards', newRecognition.id), newRecognition);
      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `discretionary_awards/${newRecognition.id}`
      );
    }

    return newRecognition;
  },

  async finaliseMonth(actor: User, monthKey: string): Promise<void> {
    if (actor.role !== 'QAID') {
      throw new Error(
        '403 Forbidden: Only the Qaid can finalise monthly standings and record medals.'
      );
    }

    const freshState = await this.fetchSnapshot('QAID', actor);
    const rankings = computeMonthlyRankings(freshState, monthKey);
    const medalWinners = rankings.filter((r) => r.medal !== null);

    const existingMedalDocs = freshState.discretionaryAwards.filter(
      (a) =>
        a.monthKey === monthKey &&
        (a.awardType === 'MONTHLY_GOLD' ||
          a.awardType === 'MONTHLY_SILVER' ||
          a.awardType === 'MONTHLY_BRONZE')
    );

    const todayStr = new Date().toISOString().slice(0, 10);
    const now = new Date().toISOString();
    const standingId = `std_${monthKey.replace('-', '_')}`;

    const winnerSummary =
      medalWinners.length > 0
        ? medalWinners
            .map((w) => `${w.medal}: ${w.fullName}${w.isTied ? ' (Tied)' : ''}`)
            .join(', ')
        : 'No medal qualifiers';

    const auditDoc = createAuditEntry({
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'FINALISE_MONTH',
      targetId: monthKey,
      summary: `Finalised ${formatMonthLabel(monthKey)} standings & recorded medals (${winnerSummary}).`,
    });

    try {
      const batch = writeBatch(db);

      for (const oldMedal of existingMedalDocs) {
        batch.delete(doc(db, 'discretionary_awards', oldMedal.id));
      }

      for (const winner of medalWinners) {
        const awardType =
          winner.medal === 'GOLD'
            ? 'MONTHLY_GOLD'
            : winner.medal === 'SILVER'
            ? 'MONTHLY_SILVER'
            : 'MONTHLY_BRONZE';
        const placeLabel =
          winner.rank === 1 ? '1st Place' : winner.rank === 2 ? '2nd Place' : '3rd Place';

        const medalAward: DiscretionaryAward = {
          id: makeId('awd'),
          userId: winner.userId,
          awardType,
          badgeCategory: null,
          points: 0,
          reason: `${placeLabel}${winner.isTied ? ' (Tied)' : ''} — ${formatMonthLabel(monthKey)} Monthly Tarbiyyat Competition (${winner.totalPoints} pts).`,
          awardDate: todayStr,
          monthKey,
          awardedBy: actor.id,
          createdAt: now,
        };
        batch.set(doc(db, 'discretionary_awards', medalAward.id), medalAward);
      }

      batch.set(doc(db, 'monthly_standings', standingId), {
        id: standingId,
        monthKey,
        status: 'CLOSED',
        finalisedAt: now,
      });

      batch.set(doc(db, 'audit_logs', auditDoc.id), auditDoc);

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `monthly_standings/${standingId}`);
    }
  },
};

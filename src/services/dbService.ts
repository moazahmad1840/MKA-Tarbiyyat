import { formatMonthLabel, RULE_BY_CODE } from '../data/rules';
import { createInitialSeedState } from '../data/seedData';
import {
  ActivityLog,
  AuditLogEntry,
  DatabaseState,
  DiscretionaryAward,
  RecognitionCategory,
  User,
} from '../types/tarbiyyat';
import { computeMonthlyRankings, roundHalf, validateActivityEntry } from './scoringEngine';

const STORAGE_KEY = 'mka_rotherham_tarbiyyat_db_v2';
const SESSION_KEY = 'mka_rotherham_session_v2';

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
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function loadState(): DatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.activityLogs)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed state if storage is malformed
  }
  const initial = createInitialSeedState();
  saveState(initial);
  return initial;
}

function saveState(state: DatabaseState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function appendAudit(
  state: DatabaseState,
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): void {
  state.auditLogs.unshift({
    ...entry,
    id: makeId('aud'),
    timestamp: new Date().toISOString(),
  });
}

export const dbService = {
  getState(): DatabaseState {
    return loadState();
  },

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
      // Ignore storage errors
    }
  },

  authenticate(email: string, password: string): User {
    const state = loadState();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      throw new Error('Please enter both your email address and password.');
    }

    const user = state.users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (!user || !user.passwordHash || user.passwordHash !== hashPassword(password)) {
      throw new Error('Invalid email address or password.');
    }

    this.setSessionUserId(user.id);
    return user;
  },

  signOut(): void {
    this.setSessionUserId(null);
  },

  registerKhadim(input: {
    fullName: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
  }): { user: User; state: DatabaseState } {
    const state = loadState();
    const trimmedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.fullName.trim();

    if (!trimmedName) {
      throw new Error('Full Name is required.');
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (!input.password || input.password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }

    const exists = state.users.some(
      (u) =>
        u.email.toLowerCase() === trimmedEmail ||
        u.username.toLowerCase() === trimmedEmail
    );
    if (exists) {
      throw new Error('An account with this email address already exists.');
    }

    const baseUsername = trimmedEmail.split('@')[0].replace(/[^a-z0-9]/g, '') || 'khadim';
    const newUser: User = {
      id: makeId('usr'),
      fullName: trimmedName,
      email: trimmedEmail,
      username: baseUsername,
      role: 'KHADIM',
      status: 'PENDING',
      area: input.area?.trim() || 'Rotherham',
      phone: input.phone?.trim() || undefined,
      passwordHash: hashPassword(input.password),
      createdAt: new Date().toISOString(),
    };

    state.users.push(newUser);
    appendAudit(state, {
      actorId: newUser.id,
      actorRole: 'KHADIM',
      action: 'REGISTER_USER',
      targetId: newUser.id,
      summary: `New Khadim registration submitted by ${newUser.fullName} (${newUser.area}) — awaiting Qaid approval.`,
    });

    saveState(state);
    this.setSessionUserId(newUser.id);
    return { user: newUser, state };
  },

  approveUser(actor: User, targetUserId: string): DatabaseState {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can approve Khadim registrations.');
    }
    const state = loadState();
    const target = state.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('User record not found.');

    target.status = 'APPROVED';
    target.approvedBy = actor.id;
    target.approvedAt = new Date().toISOString();
    target.rejectionNote = undefined;

    appendAudit(state, {
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'APPROVE_USER',
      targetId: target.id,
      summary: `Approved Khadim registration for ${target.fullName} (${target.area || 'Rotherham'}).`,
    });

    saveState(state);
    return state;
  },

  rejectUser(actor: User, targetUserId: string, note?: string): DatabaseState {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can reject Khadim registrations.');
    }
    const state = loadState();
    const target = state.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('User record not found.');

    target.status = 'REJECTED';
    target.rejectionNote = note?.trim() || 'Registration declined by Qaid.';

    appendAudit(state, {
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'REJECT_USER',
      targetId: target.id,
      summary: `Rejected registration for ${target.fullName}${note?.trim() ? ` (${note.trim()})` : ''}.`,
    });

    saveState(state);
    return state;
  },

  logActivity(
    actor: User,
    input: {
      userId: string;
      activityCode: string;
      quantity: number;
      activityDate: string;
      notes?: string;
    }
  ): { state: DatabaseState; log: ActivityLog; warning?: string } {
    if (actor.status !== 'APPROVED') {
      throw new Error('403 Forbidden: Your account must be approved by the Qaid before logging activities.');
    }
    if (actor.role !== 'QAID' && actor.id !== input.userId) {
      throw new Error('403 Forbidden: Khuddam can only log activities for their own account.');
    }

    const state = loadState();
    const validation = validateActivityEntry({
      state,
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
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    state.activityLogs.unshift(newLog);
    const subject = state.users.find((u) => u.id === input.userId);
    appendAudit(state, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'LOG_ACTIVITY',
      targetId: newLog.id,
      summary: `${subject?.fullName || actor.fullName} logged +${totalPoints} pts for ${newLog.activityLabel} (${newLog.activityDate}).`,
    });

    saveState(state);
    return { state, log: newLog, warning: validation.warning };
  },

  updateActivity(
    actor: User,
    logId: string,
    updates: {
      activityCode: string;
      quantity: number;
      activityDate: string;
      notes?: string;
    }
  ): { state: DatabaseState; warning?: string } {
    const state = loadState();
    const existing = state.activityLogs.find((l) => l.id === logId);
    if (!existing) throw new Error('Activity log not found.');

    if (actor.role !== 'QAID' && existing.userId !== actor.id) {
      throw new Error('403 Forbidden: You can only edit your own activity entries.');
    }
    if (actor.role !== 'QAID' && existing.monthKey !== state.activeMonthKey) {
      throw new Error('403 Forbidden: Past competition months are closed and cannot be edited.');
    }

    const validation = validateActivityEntry({
      state,
      actor,
      userId: existing.userId,
      activityCode: updates.activityCode,
      quantity: updates.quantity,
      activityDate: updates.activityDate,
      editingLogId: logId,
    });

    if (!validation.valid) {
      throw new Error(validation.error || 'Activity update validation failed.');
    }

    const rule = RULE_BY_CODE[updates.activityCode];
    const qty = rule.allowQuantity ? updates.quantity : 1;
    const totalPoints = roundHalf(rule.points * qty);

    existing.category = rule.category;
    existing.activityCode = rule.code;
    existing.activityLabel = `${rule.name} (${rule.variant})`;
    existing.quantity = qty;
    existing.unitPoints = rule.points;
    existing.totalPoints = totalPoints;
    existing.activityDate = updates.activityDate;
    existing.monthKey = updates.activityDate.slice(0, 7);
    existing.notes = updates.notes?.trim() || undefined;

    appendAudit(state, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'UPDATE_ACTIVITY',
      targetId: existing.id,
      summary: `${actor.fullName} updated ${existing.activityLabel} to +${totalPoints} pts (${existing.activityDate}).`,
    });

    saveState(state);
    return { state, warning: validation.warning };
  },

  deleteActivity(actor: User, logId: string): DatabaseState {
    const state = loadState();
    const idx = state.activityLogs.findIndex((l) => l.id === logId);
    if (idx === -1) throw new Error('Activity log not found.');

    const existing = state.activityLogs[idx];
    if (actor.role !== 'QAID' && existing.userId !== actor.id) {
      throw new Error('403 Forbidden: You can only delete your own activity entries.');
    }
    if (actor.role !== 'QAID' && existing.monthKey !== state.activeMonthKey) {
      throw new Error('403 Forbidden: Past competition months are closed and cannot be deleted.');
    }

    state.activityLogs.splice(idx, 1);
    appendAudit(state, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'DELETE_ACTIVITY',
      targetId: existing.id,
      summary: `${actor.fullName} removed ${existing.activityLabel} (-${existing.totalPoints} pts) on ${existing.activityDate}.`,
    });

    saveState(state);
    return state;
  },

  awardDiscretionaryPoints(
    actor: User,
    input: {
      userId: string;
      tier: 'DISCRETIONARY_100' | 'DISCRETIONARY_20';
      reason: string;
      awardDate: string;
    }
  ): { state: DatabaseState; award: DiscretionaryAward } {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can award discretionary points.');
    }

    const state = loadState();
    const recipient = state.users.find(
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

    state.discretionaryAwards.unshift(newAward);
    appendAudit(state, {
      actorId: actor.id,
      actorRole: 'QAID',
      action: input.tier === 'DISCRETIONARY_100' ? 'AWARD_DISCRETIONARY_100' : 'AWARD_DISCRETIONARY_20',
      targetId: recipient.id,
      summary: `Awarded ${points} discretionary points to ${recipient.fullName} (${formatMonthLabel(newAward.monthKey)}): "${reason}"`,
    });

    saveState(state);
    return { state, award: newAward };
  },

  issueRecognition(
    actor: User,
    input: {
      userId: string;
      badgeCategory: RecognitionCategory;
      reason: string;
      awardDate: string;
    }
  ): { state: DatabaseState; award: DiscretionaryAward } {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can issue participation recognitions.');
    }

    const state = loadState();
    const recipient = state.users.find(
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

    state.discretionaryAwards.unshift(newRecognition);
    appendAudit(state, {
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'ISSUE_RECOGNITION',
      targetId: recipient.id,
      summary: `Issued "${input.badgeCategory}" recognition to ${recipient.fullName}: "${reason}"`,
    });

    saveState(state);
    return { state, award: newRecognition };
  },

  finaliseMonth(actor: User, monthKey: string): DatabaseState {
    if (actor.role !== 'QAID') {
      throw new Error('403 Forbidden: Only the Qaid can finalise monthly standings and record medals.');
    }

    const state = loadState();
    const rankings = computeMonthlyRankings(state, monthKey);
    const medalWinners = rankings.filter((r) => r.medal !== null);

    // Replace any existing medal records for this month so finalisation is idempotent
    state.discretionaryAwards = state.discretionaryAwards.filter(
      (a) =>
        !(
          a.monthKey === monthKey &&
          (a.awardType === 'MONTHLY_GOLD' ||
            a.awardType === 'MONTHLY_SILVER' ||
            a.awardType === 'MONTHLY_BRONZE')
        )
    );

    const todayStr = new Date().toISOString().slice(0, 10);
    for (const winner of medalWinners) {
      const awardType =
        winner.medal === 'GOLD'
          ? 'MONTHLY_GOLD'
          : winner.medal === 'SILVER'
          ? 'MONTHLY_SILVER'
          : 'MONTHLY_BRONZE';
      const placeLabel =
        winner.rank === 1 ? '1st Place' : winner.rank === 2 ? '2nd Place' : '3rd Place';

      state.discretionaryAwards.unshift({
        id: makeId('awd'),
        userId: winner.userId,
        awardType,
        badgeCategory: null,
        points: 0,
        reason: `${placeLabel}${winner.isTied ? ' (Tied)' : ''} — ${formatMonthLabel(monthKey)} Monthly Tarbiyyat Competition (${winner.totalPoints} pts).`,
        awardDate: todayStr,
        monthKey,
        awardedBy: actor.id,
        createdAt: new Date().toISOString(),
      });
    }

    const snapshotIdx = state.monthlyStandings.findIndex((s) => s.monthKey === monthKey);
    const snapshot = {
      id: `std_${monthKey.replace('-', '_')}`,
      monthKey,
      status: 'CLOSED' as const,
      finalisedAt: new Date().toISOString(),
      rankings,
    };

    if (snapshotIdx >= 0) {
      state.monthlyStandings[snapshotIdx] = snapshot;
    } else {
      state.monthlyStandings.push(snapshot);
    }

    const winnerSummary =
      medalWinners.length > 0
        ? medalWinners
            .map((w) => `${w.medal}: ${w.fullName}${w.isTied ? ' (Tied)' : ''}`)
            .join(', ')
        : 'No medal qualifiers';

    appendAudit(state, {
      actorId: actor.id,
      actorRole: 'QAID',
      action: 'FINALISE_MONTH',
      targetId: monthKey,
      summary: `Finalised ${formatMonthLabel(monthKey)} standings & recorded medals (${winnerSummary}).`,
    });

    saveState(state);
    return state;
  },
};

import { ACTIVITY_CATEGORIES, RULE_BY_CODE } from '../data/rules';
import {
  ActivityCategory,
  ActivityLog,
  CategoryBreakdown,
  CumulativeStanding,
  DatabaseState,
  DiscretionaryAward,
  MedalType,
  RankedStanding,
  RecognitionCategory,
  User,
} from '../types/tarbiyyat';

export function roundHalf(val: number): number {
  return Math.round(val * 2) / 2;
}

export function formatPoints(val: number): string {
  const rounded = roundHalf(val);
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function getIsoWeekKey(dateStr: string): string {
  const date = new Date(`${dateStr}T12:00:00Z`);
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function emptyCategoryBreakdown(): CategoryBreakdown {
  return {
    TARBIYYAT_SALAT: 0,
    AITMAAD: 0,
    TALIM: 0,
    SEJ: 0,
    WEA: 0,
    KEK: 0,
    MAAL: 0,
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
}

export function validateActivityEntry(params: {
  state: DatabaseState;
  actor: User;
  userId: string;
  activityCode: string;
  quantity: number;
  activityDate: string;
  editingLogId?: string;
}): ValidationResult {
  const { state, actor, userId, activityCode, quantity, activityDate, editingLogId } = params;
  const rule = RULE_BY_CODE[activityCode];
  if (!rule) {
    return { valid: false, error: 'Selected activity rule does not exist.' };
  }

  if (!activityDate || !/^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
    return { valid: false, error: 'Please select a valid calendar date.' };
  }

  const monthKey = activityDate.slice(0, 7);
  if (actor.role !== 'QAID' && monthKey !== state.activeMonthKey) {
    return {
      valid: false,
      error: `Khuddam can only log or edit activities in the active competition month (${state.activeMonthKey}).`,
    };
  }

  const otherLogs = state.activityLogs.filter(
    (log) => log.userId === userId && log.id !== editingLogId
  );

  // 1. Daily Salat combined cap of 5 prayers per date
  const salatCodes = new Set(['SALAT_HOME', 'SALAT_CONG_HOME', 'SALAT_MOSQUE']);
  if (salatCodes.has(activityCode)) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      return { valid: false, error: 'Daily Salat quantity must be between 1 and 5 prayers.' };
    }
    const loggedOnDate = otherLogs
      .filter((l) => l.activityDate === activityDate && salatCodes.has(l.activityCode))
      .reduce((sum, l) => sum + l.quantity, 0);

    if (loggedOnDate + quantity > 5) {
      return {
        valid: false,
        error: `Daily Salat limit reached: ${loggedOnDate}/5 prayers already logged for ${activityDate}. You can log up to ${5 - loggedOnDate} more.`,
      };
    }
  }

  // 2. Daily Holy Quran Recitation: max 1 per date
  if (activityCode === 'DAILY_QURAN') {
    const duplicate = otherLogs.some(
      (l) => l.activityDate === activityDate && l.activityCode === 'DAILY_QURAN'
    );
    if (duplicate) {
      return {
        valid: false,
        error: `Daily Holy Quran Recitation has already been logged for ${activityDate}.`,
      };
    }
  }

  const weekKey = getIsoWeekKey(activityDate);
  let warning: string | undefined;

  // 3. Friday Prayers: max 1 per week + Friday check soft warning
  if (activityCode === 'FRIDAY_PRAYERS') {
    const sameWeek = otherLogs.some(
      (l) => l.activityCode === 'FRIDAY_PRAYERS' && getIsoWeekKey(l.activityDate) === weekKey
    );
    if (sameWeek) {
      return {
        valid: false,
        error: 'Friday Prayers can only be logged once per calendar week.',
      };
    }
    const dayOfWeek = new Date(`${activityDate}T12:00:00`).getDay();
    if (dayOfWeek !== 5) {
      warning = 'Note: the selected date is not a Friday. You may continue if logging retrospectively for this week.';
    }
  }

  // 4. Friday Sermon (Live / Recorded): mutually exclusive 1 per calendar week
  if (activityCode === 'FRIDAY_SERMON_LIVE' || activityCode === 'FRIDAY_SERMON_RECORDED') {
    const existingSermon = otherLogs.find(
      (l) =>
        (l.activityCode === 'FRIDAY_SERMON_LIVE' ||
          l.activityCode === 'FRIDAY_SERMON_RECORDED') &&
        getIsoWeekKey(l.activityDate) === weekKey
    );
    if (existingSermon) {
      return {
        valid: false,
        error: `A Friday Sermon (${existingSermon.activityCode === 'FRIDAY_SERMON_LIVE' ? 'Live' : 'Recorded'}) is already logged for this week.`,
      };
    }
  }

  // 5. This Week with Huzoor: max 1 per week
  if (activityCode === 'THIS_WEEK_HUZOOR') {
    const sameWeek = otherLogs.some(
      (l) => l.activityCode === 'THIS_WEEK_HUZOOR' && getIsoWeekKey(l.activityDate) === weekKey
    );
    if (sameWeek) {
      return {
        valid: false,
        error: 'This Week with Huzoor can only be logged once per calendar week.',
      };
    }
  }

  // 6. Monthly Tahajjud & Namaz behind Huzoor: max 1 per month
  if (activityCode === 'MONTHLY_TAHAJJUD' || activityCode === 'NAMAZ_BEHIND_HUZOOR') {
    const sameMonth = otherLogs.some(
      (l) => l.activityCode === activityCode && l.monthKey === monthKey
    );
    if (sameMonth) {
      return {
        valid: false,
        error: `${rule.name} can only be logged once per calendar month.`,
      };
    }
  }

  // 7. SeJ Physical Activity (Group / Individual): once per week guardrail
  if (activityCode === 'SEJ_GROUP' || activityCode === 'SEJ_INDIVIDUAL') {
    const sameSubTypeWeek = otherLogs.some(
      (l) => l.activityCode === activityCode && getIsoWeekKey(l.activityDate) === weekKey
    );
    if (sameSubTypeWeek) {
      return {
        valid: false,
        error: `${rule.name} is limited to once per calendar week.`,
      };
    }
    const otherSejType = activityCode === 'SEJ_GROUP' ? 'SEJ_INDIVIDUAL' : 'SEJ_GROUP';
    const hasOtherSejThisWeek = otherLogs.some(
      (l) => l.activityCode === otherSejType && getIsoWeekKey(l.activityDate) === weekKey
    );
    if (hasOtherSejThisWeek) {
      warning = 'Heads up: you already logged an SeJ physical activity this week (standard guideline is once per week).';
    }
  }

  // 8. Maal Paid for whole Year: max 1 per year
  if (activityCode === 'MAAL_WHOLE_YEAR') {
    const yearKey = activityDate.slice(0, 4);
    const sameYear = otherLogs.some(
      (l) => l.activityCode === 'MAAL_WHOLE_YEAR' && l.activityDate.slice(0, 4) === yearKey
    );
    if (sameYear) {
      return {
        valid: false,
        error: `Chanda / Maal (Paid for whole Year) has already been logged for ${yearKey}.`,
      };
    }
  }

  return { valid: true, warning };
}

export function computeMonthlyRankings(
  state: DatabaseState,
  monthKey: string
): RankedStanding[] {
  const approvedKhuddam = state.users.filter(
    (u) => u.role === 'KHADIM' && u.status === 'APPROVED'
  );

  const monthLogs = state.activityLogs.filter((l) => l.monthKey === monthKey);
  const monthDiscretionary = state.discretionaryAwards.filter(
    (a) =>
      a.monthKey === monthKey &&
      (a.awardType === 'DISCRETIONARY_100' || a.awardType === 'DISCRETIONARY_20')
  );

  const raw = approvedKhuddam.map((user) => {
    const userLogs = monthLogs.filter((l) => l.userId === user.id);
    const breakdown = emptyCategoryBreakdown();
    let activityPoints = 0;

    for (const log of userLogs) {
      breakdown[log.category] = roundHalf(breakdown[log.category] + log.totalPoints);
      activityPoints = roundHalf(activityPoints + log.totalPoints);
    }

    const discretionaryPoints = roundHalf(
      monthDiscretionary
        .filter((a) => a.userId === user.id)
        .reduce((sum, a) => sum + a.points, 0)
    );

    const totalPoints = roundHalf(activityPoints + discretionaryPoints);

    let topCategory: ActivityCategory | null = null;
    let topVal = 0;
    for (const cat of ACTIVITY_CATEGORIES) {
      if (breakdown[cat] > topVal) {
        topVal = breakdown[cat];
        topCategory = cat;
      }
    }

    return {
      userId: user.id,
      fullName: user.fullName,
      area: user.area,
      activityPoints,
      discretionaryPoints,
      totalPoints,
      categoryBreakdown: breakdown,
      topCategory,
    };
  });

  // Sort by totalPoints descending, then alphabetically by fullName
  raw.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    return a.fullName.localeCompare(b.fullName);
  });

  // Standard Competition Ranking ("1-2-2-4")
  const ranks: number[] = [];
  const rankFreq: Record<number, number> = {};

  for (let i = 0; i < raw.length; i++) {
    const r = i === 0 ? 1 : raw[i].totalPoints === raw[i - 1].totalPoints ? ranks[i - 1] : i + 1;
    ranks.push(r);
    rankFreq[r] = (rankFreq[r] || 0) + 1;
  }

  return raw.map((item, idx) => {
    const rank = ranks[idx];
    const isTied = rankFreq[rank] > 1;
    let medal: MedalType = null;
    if (item.totalPoints > 0) {
      if (rank === 1) medal = 'GOLD';
      else if (rank === 2) medal = 'SILVER';
      else if (rank === 3) medal = 'BRONZE';
    }
    return {
      ...item,
      rank,
      medal,
      isTied,
    };
  });
}

export function getAllMonthKeys(state: DatabaseState): string[] {
  const keys = new Set<string>();
  keys.add(state.activeMonthKey);
  state.monthlyStandings.forEach((m) => keys.add(m.monthKey));
  state.activityLogs.forEach((l) => keys.add(l.monthKey));
  state.discretionaryAwards.forEach((a) => keys.add(a.monthKey));
  return Array.from(keys).sort();
}

export function computeCumulativeRankings(state: DatabaseState): CumulativeStanding[] {
  const approvedKhuddam = state.users.filter(
    (u) => u.role === 'KHADIM' && u.status === 'APPROVED'
  );
  const monthKeys = getAllMonthKeys(state);

  // Build medal counts across closed months (from persisted medal awards or computed closed snapshots)
  const medalCounts: Record<string, { gold: number; silver: number; bronze: number }> = {};
  for (const u of approvedKhuddam) {
    medalCounts[u.id] = { gold: 0, silver: 0, bronze: 0 };
  }

  // Count from awards table for MONTHLY_GOLD / MONTHLY_SILVER / MONTHLY_BRONZE
  for (const awd of state.discretionaryAwards) {
    if (!medalCounts[awd.userId]) continue;
    if (awd.awardType === 'MONTHLY_GOLD') medalCounts[awd.userId].gold += 1;
    if (awd.awardType === 'MONTHLY_SILVER') medalCounts[awd.userId].silver += 1;
    if (awd.awardType === 'MONTHLY_BRONZE') medalCounts[awd.userId].bronze += 1;
  }

  const raw = approvedKhuddam.map((user) => {
    const userLogs = state.activityLogs.filter((l) => l.userId === user.id);
    const activityPoints = roundHalf(userLogs.reduce((sum, l) => sum + l.totalPoints, 0));

    const userDiscretionary = state.discretionaryAwards.filter(
      (a) =>
        a.userId === user.id &&
        (a.awardType === 'DISCRETIONARY_100' || a.awardType === 'DISCRETIONARY_20')
    );
    const discretionaryPoints = roundHalf(
      userDiscretionary.reduce((sum, a) => sum + a.points, 0)
    );

    const totalPoints = roundHalf(activityPoints + discretionaryPoints);

    const activeMonthsSet = new Set<string>();
    userLogs.forEach((l) => activeMonthsSet.add(l.monthKey));
    userDiscretionary.forEach((a) => activeMonthsSet.add(a.monthKey));
    const activeMonths = activeMonthsSet.size;
    const divisor = Math.max(1, monthKeys.length);
    const monthlyAverage = roundHalf(totalPoints / divisor);

    const userRecognitions = state.discretionaryAwards.filter(
      (a) => a.userId === user.id && a.awardType === 'RECOGNITION'
    );
    const badges = Array.from(
      new Set(
        userRecognitions
          .map((r) => r.badgeCategory)
          .filter((b): b is RecognitionCategory => b !== null)
      )
    );

    return {
      userId: user.id,
      fullName: user.fullName,
      area: user.area,
      activityPoints,
      discretionaryPoints,
      totalPoints,
      activeMonths,
      monthlyAverage,
      goldCount: medalCounts[user.id]?.gold || 0,
      silverCount: medalCounts[user.id]?.silver || 0,
      bronzeCount: medalCounts[user.id]?.bronze || 0,
      recognitionCount: userRecognitions.length,
      badges,
    };
  });

  raw.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.fullName.localeCompare(b.fullName);
  });

  const ranks: number[] = [];
  const freq: Record<number, number> = {};
  for (let i = 0; i < raw.length; i++) {
    const r = i === 0 ? 1 : raw[i].totalPoints === raw[i - 1].totalPoints ? ranks[i - 1] : i + 1;
    ranks.push(r);
    freq[r] = (freq[r] || 0) + 1;
  }

  return raw.map((item, idx) => ({
    ...item,
    rank: ranks[idx],
    isTied: freq[ranks[idx]] > 1,
  }));
}

export function getDailySalatCount(
  state: DatabaseState,
  userId: string,
  dateStr: string
): number {
  const salatCodes = new Set(['SALAT_HOME', 'SALAT_CONG_HOME', 'SALAT_MOSQUE']);
  return state.activityLogs
    .filter((l) => l.userId === userId && l.activityDate === dateStr && salatCodes.has(l.activityCode))
    .reduce((sum, l) => sum + l.quantity, 0);
}

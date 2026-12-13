import { DatabaseState, MonthlyStandingSnapshot, User } from '../types/tarbiyyat';

export const ACTIVE_MONTH_KEY = '2026-12';

const SEED_USERS: User[] = [
  {
    id: 'usr_qaid_01',
    fullName: 'Ihtisham Umair',
    email: 'qaid.rotherham@khuddam.co.uk',
    username: 'iumair',
    role: 'QAID',
    status: 'APPROVED',
    area: 'Rotherham',
    passwordHash: '1b3bac24e64ca1',
    createdAt: '2026-12-01T09:00:00Z',
    approvedBy: 'SYSTEM',
    approvedAt: '2026-12-01T09:00:00Z',
  },
];

const SEED_MONTHLY_STANDINGS: MonthlyStandingSnapshot[] = [
  {
    id: 'std_2026_12',
    monthKey: ACTIVE_MONTH_KEY,
    status: 'ACTIVE',
    rankings: [],
  },
];

export function createInitialSeedState(): DatabaseState {
  return {
    activeMonthKey: ACTIVE_MONTH_KEY,
    users: JSON.parse(JSON.stringify(SEED_USERS)),
    activityLogs: [],
    discretionaryAwards: [],
    monthlyStandings: JSON.parse(JSON.stringify(SEED_MONTHLY_STANDINGS)),
    auditLogs: [],
  };
}

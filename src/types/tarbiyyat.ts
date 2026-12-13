export type UserRole = 'KHADIM' | 'QAID';
export type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ActivityCategory =
  | 'TARBIYYAT_SALAT'
  | 'AITMAAD'
  | 'TALIM'
  | 'SEJ'
  | 'WEA'
  | 'KEK'
  | 'MAAL';

export type AwardType =
  | 'DISCRETIONARY_100'
  | 'DISCRETIONARY_20'
  | 'RECOGNITION'
  | 'MONTHLY_GOLD'
  | 'MONTHLY_SILVER'
  | 'MONTHLY_BRONZE';

export type RecognitionCategory =
  | 'Salat & Tarbiyyat Consistency'
  | 'Khidmat-e-Khalq (Charity & Service)'
  | 'Talim Excellence'
  | 'Waqar-e-Amal & Brotherhood'
  | 'Outstanding Overall Effort';

export type MedalType = 'GOLD' | 'SILVER' | 'BRONZE' | null;

export type AuditAction =
  | 'REGISTER_USER'
  | 'APPROVE_USER'
  | 'REJECT_USER'
  | 'LOG_ACTIVITY'
  | 'UPDATE_ACTIVITY'
  | 'DELETE_ACTIVITY'
  | 'AWARD_DISCRETIONARY_100'
  | 'AWARD_DISCRETIONARY_20'
  | 'ISSUE_RECOGNITION'
  | 'FINALISE_MONTH';

export interface User {
  id: string;
  fullName: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  area?: string;
  phone?: string;
  passwordHash?: string;
  rejectionNote?: string;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  category: ActivityCategory;
  activityCode: string;
  activityLabel: string;
  quantity: number;
  unitPoints: number;
  totalPoints: number;
  activityDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  notes?: string;
  createdAt: string;
}

export interface DiscretionaryAward {
  id: string;
  userId: string;
  awardType: AwardType;
  badgeCategory: RecognitionCategory | null;
  points: number;
  reason: string;
  awardDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  awardedBy: string;
  createdAt: string;
}

export type CategoryBreakdown = Record<ActivityCategory, number>;

export interface RankedStanding {
  userId: string;
  fullName: string;
  area?: string;
  rank: number;
  medal: MedalType;
  isTied: boolean;
  activityPoints: number;
  discretionaryPoints: number;
  totalPoints: number;
  categoryBreakdown: CategoryBreakdown;
  topCategory: ActivityCategory | null;
}

export interface MonthlyStandingSnapshot {
  id: string;
  monthKey: string;
  status: 'CLOSED' | 'ACTIVE';
  finalisedAt?: string;
  rankings: RankedStanding[];
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: UserRole | 'SYSTEM';
  action: AuditAction;
  targetId: string;
  summary: string;
  timestamp: string;
}

export interface CumulativeStanding {
  userId: string;
  fullName: string;
  area?: string;
  rank: number;
  isTied: boolean;
  activityPoints: number;
  discretionaryPoints: number;
  totalPoints: number;
  activeMonths: number;
  monthlyAverage: number;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  recognitionCount: number;
  badges: RecognitionCategory[];
}

export interface ActivityRule {
  code: string;
  category: ActivityCategory;
  name: string;
  variant: string;
  points: number;
  frequencyRule: string;
  allowQuantity: boolean;
  maxQuantity?: number;
  unitLabel: string;
  isQaidOnly?: boolean;
}

export interface DatabaseState {
  activeMonthKey: string;
  users: User[];
  activityLogs: ActivityLog[];
  discretionaryAwards: DiscretionaryAward[];
  monthlyStandings: MonthlyStandingSnapshot[];
  auditLogs: AuditLogEntry[];
}

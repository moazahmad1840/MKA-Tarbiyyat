import {
  ActivityLog,
  AuditLogEntry,
  DatabaseState,
  DiscretionaryAward,
  MonthlyStandingSnapshot,
  User,
} from '../types/tarbiyyat';
import { RULE_BY_CODE } from './rules';

export const ACTIVE_MONTH_KEY = '2026-12';
export const CLOSED_MONTH_KEYS = ['2026-09', '2026-10', '2026-11'];

function makeLog(
  id: string,
  userId: string,
  code: string,
  activityDate: string,
  quantity = 1,
  notes?: string
): ActivityLog {
  const rule = RULE_BY_CODE[code];
  const monthKey = activityDate.slice(0, 7);
  const totalPoints = Math.round(rule.points * quantity * 10) / 10;
  return {
    id,
    userId,
    category: rule.category,
    activityCode: code,
    activityLabel: `${rule.name} (${rule.variant})`,
    quantity,
    unitPoints: rule.points,
    totalPoints,
    activityDate,
    monthKey,
    notes,
    createdAt: `${activityDate}T20:15:00Z`,
  };
}

const SEED_USERS: User[] = [
  {
    id: 'usr_qaid_01',
    fullName: 'Imran Siddiqui',
    email: 'qaid@mkarotherham.org.uk',
    username: 'isiddiqui',
    role: 'QAID',
    status: 'APPROVED',
    area: 'Clifton, Rotherham',
    phone: '07700 900101',
    createdAt: '2026-01-10T09:00:00Z',
    approvedBy: 'SYSTEM',
    approvedAt: '2026-01-10T09:00:00Z',
  },
  {
    id: 'usr_01',
    fullName: 'Bilal Ahmed',
    email: 'bilal.ahmed@mkarotherham.org.uk',
    username: 'bahmed',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Moorgate, Rotherham',
    phone: '07700 900211',
    createdAt: '2026-08-12T10:00:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-12T12:15:00Z',
  },
  {
    id: 'usr_02',
    fullName: 'Hamza Tariq',
    email: 'hamza.tariq@mkarotherham.org.uk',
    username: 'htariq',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Eastwood, Rotherham',
    phone: '07700 900212',
    createdAt: '2026-08-14T11:20:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-14T15:00:00Z',
  },
  {
    id: 'usr_03',
    fullName: 'Usman Malik',
    email: 'usman.malik@mkarotherham.org.uk',
    username: 'umalik',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Wickersley, Rotherham',
    phone: '07700 900213',
    createdAt: '2026-08-16T09:40:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-16T14:00:00Z',
  },
  {
    id: 'usr_04',
    fullName: 'Salman Qureshi',
    email: 'salman.qureshi@mkarotherham.org.uk',
    username: 'squreshi',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Clifton, Rotherham',
    phone: '07700 900214',
    createdAt: '2026-08-19T16:10:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-19T18:30:00Z',
  },
  {
    id: 'usr_05',
    fullName: 'Zeeshan Butt',
    email: 'zeeshan.butt@mkarotherham.org.uk',
    username: 'zbutt',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Brinsworth, Rotherham',
    phone: '07700 900215',
    createdAt: '2026-08-21T12:00:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-21T17:00:00Z',
  },
  {
    id: 'usr_06',
    fullName: 'Danish Raza',
    email: 'danish.raza@mkarotherham.org.uk',
    username: 'draza',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Herringthorpe, Rotherham',
    phone: '07700 900216',
    createdAt: '2026-08-24T10:30:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-24T13:15:00Z',
  },
  {
    id: 'usr_07',
    fullName: 'Farhan Mahmood',
    email: 'farhan.mahmood@mkarotherham.org.uk',
    username: 'fmahmood',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Whiston, Rotherham',
    phone: '07700 900217',
    createdAt: '2026-08-27T14:45:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-08-27T19:00:00Z',
  },
  {
    id: 'usr_08',
    fullName: 'Adeel Hussain',
    email: 'adeel.hussain@mkarotherham.org.uk',
    username: 'ahussain',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Eastwood, Rotherham',
    phone: '07700 900218',
    createdAt: '2026-09-02T09:15:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-09-02T11:30:00Z',
  },
  {
    id: 'usr_09',
    fullName: 'Kamran Chaudhary',
    email: 'kamran.chaudhary@mkarotherham.org.uk',
    username: 'kchaudhary',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Moorgate, Rotherham',
    phone: '07700 900219',
    createdAt: '2026-09-04T13:00:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-09-04T16:40:00Z',
  },
  {
    id: 'usr_10',
    fullName: 'Tariq Mahmood',
    email: 'tariq.mahmood@mkarotherham.org.uk',
    username: 'tmahmood',
    role: 'KHADIM',
    status: 'APPROVED',
    area: 'Clifton, Rotherham',
    phone: '07700 900220',
    createdAt: '2026-09-05T10:00:00Z',
    approvedBy: 'usr_qaid_01',
    approvedAt: '2026-09-05T14:30:00Z',
  },
  // Pending registrations
  {
    id: 'usr_p01',
    fullName: 'Saad Nadeem',
    email: 'saad.nadeem@mkarotherham.org.uk',
    username: 'snadeem',
    role: 'KHADIM',
    status: 'PENDING',
    area: 'Eastwood, Rotherham',
    phone: '07700 900301',
    createdAt: '2026-12-10T18:20:00Z',
  },
  {
    id: 'usr_p02',
    fullName: 'Yusuf Rashid',
    email: 'yusuf.rashid@mkarotherham.org.uk',
    username: 'yrashid',
    role: 'KHADIM',
    status: 'PENDING',
    area: 'Wickersley, Rotherham',
    phone: '07700 900302',
    createdAt: '2026-12-11T11:05:00Z',
  },
  {
    id: 'usr_p03',
    fullName: 'Hassan Javed',
    email: 'hassan.javed@mkarotherham.org.uk',
    username: 'hjaved',
    role: 'KHADIM',
    status: 'PENDING',
    area: 'Moorgate, Rotherham',
    phone: '07700 900303',
    createdAt: '2026-12-12T15:40:00Z',
  },
];

// Build comprehensive logs across 2026-09, 2026-10, 2026-11, and 2026-12
// Notice October 2026 has a deliberate tie for 2nd place (Silver - Tied) between usr_02 (Hamza Tariq) and usr_03 (Usman Malik)!
function generateSeedLogs(): ActivityLog[] {
  const logs: ActivityLog[] = [];
  let seq = 1001;
  const push = (userId: string, code: string, date: string, qty = 1, notes?: string) => {
    logs.push(makeLog(`act_${seq++}`, userId, code, date, qty, notes));
  };

  // --- SEPTEMBER 2026 (2026-09) ---
  // usr_02 Hamza Tariq (1st in Sep)
  for (const d of ['2026-09-02', '2026-09-04', '2026-09-07', '2026-09-09', '2026-09-12', '2026-09-15', '2026-09-18', '2026-09-21', '2026-09-24', '2026-09-27']) {
    push('usr_02', 'SALAT_MOSQUE', d, 3, 'Fajr, Maghrib & Isha');
    push('usr_02', 'DAILY_QURAN', d, 1);
  }
  push('usr_02', 'FRIDAY_PRAYERS', '2026-09-04');
  push('usr_02', 'FRIDAY_PRAYERS', '2026-09-11');
  push('usr_02', 'FRIDAY_PRAYERS', '2026-09-18');
  push('usr_02', 'FRIDAY_PRAYERS', '2026-09-25');
  push('usr_02', 'FRIDAY_SERMON_LIVE', '2026-09-04');
  push('usr_02', 'FRIDAY_SERMON_LIVE', '2026-09-11');
  push('usr_02', 'FRIDAY_SERMON_LIVE', '2026-09-18');
  push('usr_02', 'THIS_WEEK_HUZOOR', '2026-09-06');
  push('usr_02', 'THIS_WEEK_HUZOOR', '2026-09-20');
  push('usr_02', 'MONTHLY_TAHAJJUD', '2026-09-26');
  push('usr_02', 'NAMAZ_BEHIND_HUZOOR', '2026-09-28');
  push('usr_02', 'GENERAL_MEETING', '2026-09-13', 1, 'September Amila & General Meeting');
  push('usr_02', 'TALIM_TUESDAY', '2026-09-08');
  push('usr_02', 'TALIM_TUESDAY', '2026-09-22');
  push('usr_02', 'SEJ_GROUP', '2026-09-12', 1, 'Rotherham Majlis Badminton');
  push('usr_02', 'WEA_SESSION', '2026-09-19', 1, 'Mosque grounds tidy up');
  push('usr_02', 'MAAL_STANDING_ORDER', '2026-09-05');

  // usr_01 Bilal Ahmed (2nd in Sep)
  for (const d of ['2026-09-03', '2026-09-06', '2026-09-10', '2026-09-14', '2026-09-17', '2026-09-20', '2026-09-25', '2026-09-28']) {
    push('usr_01', 'SALAT_MOSQUE', d, 2, 'Maghrib & Isha');
    push('usr_01', 'SALAT_HOME', d, 2, 'Zuhr & Asr');
    push('usr_01', 'DAILY_QURAN', d, 1);
  }
  push('usr_01', 'FRIDAY_PRAYERS', '2026-09-04');
  push('usr_01', 'FRIDAY_PRAYERS', '2026-09-18');
  push('usr_01', 'FRIDAY_SERMON_LIVE', '2026-09-11');
  push('usr_01', 'FRIDAY_SERMON_RECORDED', '2026-09-25');
  push('usr_01', 'THIS_WEEK_HUZOOR', '2026-09-13');
  push('usr_01', 'GENERAL_MEETING', '2026-09-13');
  push('usr_01', 'KEK_BLOOD_DONATION', '2026-09-16', 1, 'NHS Doncaster & Rotherham centre');
  push('usr_01', 'DARUL_HIKM', '2026-09-18');
  push('usr_01', 'MAAL_WHOLE_YEAR', '2026-09-01', 1, 'Annual Chanda Khuddam settled');

  // usr_04 Salman Qureshi (3rd in Sep — gets +20 discretionary in Sep too)
  for (const d of ['2026-09-05', '2026-09-08', '2026-09-12', '2026-09-16', '2026-09-21', '2026-09-26']) {
    push('usr_04', 'SALAT_CONG_HOME', d, 3);
    push('usr_04', 'DAILY_QURAN', d, 1);
  }
  push('usr_04', 'FRIDAY_PRAYERS', '2026-09-11');
  push('usr_04', 'FRIDAY_PRAYERS', '2026-09-25');
  push('usr_04', 'FRIDAY_SERMON_LIVE', '2026-09-11');
  push('usr_04', 'GENERAL_MEETING', '2026-09-13');
  push('usr_04', 'SEJ_GROUP', '2026-09-06', 1, 'Peak District Cycling');
  push('usr_04', 'SEJ_GROUP', '2026-09-20', 1, 'Football session');
  push('usr_04', 'KEK_FEEDING_TREE', '2026-09-27', 1, 'Rotherham town centre food drive');
  push('usr_04', 'BOOK_OF_YEAR', '2026-09-29', 1, 'Completed Blessing of Prayer');

  // Other Khuddam in Sep
  for (const d of ['2026-09-05', '2026-09-11', '2026-09-18', '2026-09-24']) {
    push('usr_03', 'SALAT_MOSQUE', d, 2);
    push('usr_03', 'DAILY_QURAN', d, 1);
  }
  push('usr_03', 'GENERAL_MEETING', '2026-09-13');
  push('usr_03', 'TALIM_TUESDAY', '2026-09-15');
  push('usr_03', 'SEJ_INDIVIDUAL', '2026-09-19', 1, '5km run Clifton Park');

  for (const d of ['2026-09-04', '2026-09-12', '2026-09-19']) {
    push('usr_05', 'SALAT_HOME', d, 4);
    push('usr_05', 'DAILY_QURAN', d, 1);
  }
  push('usr_05', 'FRIDAY_PRAYERS', '2026-09-18');
  push('usr_05', 'WEA_SESSION', '2026-09-19');
  push('usr_06', 'SALAT_CONG_HOME', '2026-09-09', 3);
  push('usr_06', 'GENERAL_MEETING', '2026-09-13');
  push('usr_07', 'SALAT_MOSQUE', '2026-09-14', 2);
  push('usr_07', 'MAAL_PARTICIPATION', '2026-09-10');
  push('usr_08', 'SALAT_HOME', '2026-09-12', 3);
  push('usr_09', 'SEJ_INDIVIDUAL', '2026-09-16', 1, 'Evening jog');
  push('usr_10', 'SALAT_MOSQUE', '2026-09-22', 2);

  // --- OCTOBER 2026 (2026-10) ---
  // Deliberate TIE for 2nd place (Silver - Tied) between usr_02 (Hamza Tariq) and usr_03 (Usman Malik)!
  // Let's compute exact totals:
  // usr_01 Bilal Ahmed (1st Gold in Oct -> 195 pts)
  for (const d of ['2026-10-02', '2026-10-05', '2026-10-08', '2026-10-12', '2026-10-15', '2026-10-19', '2026-10-22', '2026-10-26', '2026-10-29']) {
    push('usr_01', 'SALAT_MOSQUE', d, 3); // 9 * 15 = 135
    push('usr_01', 'DAILY_QURAN', d, 1);  // 9 * 2 = 18
  }
  push('usr_01', 'FRIDAY_PRAYERS', '2026-10-09'); // 5
  push('usr_01', 'FRIDAY_PRAYERS', '2026-10-23'); // 5
  push('usr_01', 'FRIDAY_SERMON_LIVE', '2026-10-16'); // 5
  push('usr_01', 'GENERAL_MEETING', '2026-10-11'); // 15
  push('usr_01', 'TALIM_TUESDAY', '2026-10-20'); // 5
  push('usr_01', 'KEK_FEEDING_TREE', '2026-10-24'); // 10 -> Total = 198

  // usr_02 Hamza Tariq (Tied 2nd Silver in Oct -> exactly 142.5 pts)
  for (const d of ['2026-10-03', '2026-10-07', '2026-10-10', '2026-10-14', '2026-10-18', '2026-10-24']) {
    push('usr_02', 'SALAT_MOSQUE', d, 3); // 6 * 15 = 90
    push('usr_02', 'DAILY_QURAN', d, 1);  // 6 * 2 = 12
  }
  push('usr_02', 'FRIDAY_PRAYERS', '2026-10-09'); // 5
  push('usr_02', 'FRIDAY_SERMON_LIVE', '2026-10-09'); // 5
  push('usr_02', 'THIS_WEEK_HUZOOR', '2026-10-11'); // 2.5
  push('usr_02', 'GENERAL_MEETING', '2026-10-11'); // 15
  push('usr_02', 'DARUL_HIKM', '2026-10-16'); // 5
  push('usr_02', 'SEJ_GROUP', '2026-10-17'); // 5
  push('usr_02', 'FRIDAY_SERMON_RECORDED', '2026-10-23'); // 3 -> Total = 90 + 12 + 5 + 5 + 2.5 + 15 + 5 + 5 + 3 = 142.5 pts!

  // usr_03 Usman Malik (Tied 2nd Silver in Oct -> 122.5 activity pts + 20 discretionary pts = 142.5 pts!)
  for (const d of ['2026-10-04', '2026-10-09', '2026-10-13', '2026-10-17', '2026-10-25']) {
    push('usr_03', 'SALAT_MOSQUE', d, 2); // 5 * 10 = 50
    push('usr_03', 'SALAT_CONG_HOME', d, 2); // 5 * 4 = 20
    push('usr_03', 'DAILY_QURAN', d, 1); // 5 * 2 = 10
  }
  push('usr_03', 'FRIDAY_PRAYERS', '2026-10-16'); // 5
  push('usr_03', 'MONTHLY_TAHAJJUD', '2026-10-20'); // 10
  push('usr_03', 'SEJ_INDIVIDUAL', '2026-10-18'); // 2.5
  push('usr_03', 'GENERAL_MEETING', '2026-10-11'); // 15
  push('usr_03', 'MAAL_STANDING_ORDER', '2026-10-05'); // 10
  // Activity = 50 + 20 + 10 + 5 + 10 + 2.5 + 15 + 10 = 122.5 pts! Plus +20 discretionary in Oct = 142.5 pts!

  // usr_04 Salman Qureshi (4th in Oct -> 95 pts)
  for (const d of ['2026-10-06', '2026-10-12', '2026-10-19', '2026-10-26']) {
    push('usr_04', 'SALAT_MOSQUE', d, 2); // 40
    push('usr_04', 'DAILY_QURAN', d, 1); // 8
  }
  push('usr_04', 'FRIDAY_PRAYERS', '2026-10-23'); // 5
  push('usr_04', 'GENERAL_MEETING', '2026-10-11'); // 15
  push('usr_04', 'KEK_FEEDING_TREE', '2026-10-25'); // 10
  push('usr_04', 'WEA_SESSION', '2026-10-18'); // 5
  push('usr_04', 'TALIM_TUESDAY', '2026-10-13'); // 5
  push('usr_04', 'THIS_WEEK_HUZOOR', '2026-10-18'); // 2.5
  push('usr_04', 'MAAL_PARTICIPATION', '2026-10-08'); // 5 -> 95.5 pts

  // Other Khuddam in Oct
  for (const d of ['2026-10-05', '2026-10-14', '2026-10-21']) {
    push('usr_05', 'SALAT_CONG_HOME', d, 3);
    push('usr_05', 'DAILY_QURAN', d, 1);
  }
  push('usr_05', 'GENERAL_MEETING', '2026-10-11');
  push('usr_06', 'SALAT_MOSQUE', '2026-10-10', 3);
  push('usr_06', 'TALIM_TUESDAY', '2026-10-20');
  push('usr_07', 'SALAT_HOME', '2026-10-15', 4);
  push('usr_07', 'SEJ_GROUP', '2026-10-17');
  push('usr_08', 'SALAT_MOSQUE', '2026-10-18', 2);
  push('usr_09', 'WEA_SESSION', '2026-10-24');
  push('usr_10', 'SALAT_CONG_HOME', '2026-10-22', 3);

  // --- NOVEMBER 2026 (2026-11) ---
  // usr_01 Bilal Ahmed (1st Gold in Nov — includes +100 Qaid Discretionary Award!)
  for (const d of ['2026-11-02', '2026-11-06', '2026-11-10', '2026-11-14', '2026-11-19', '2026-11-24', '2026-11-28']) {
    push('usr_01', 'SALAT_MOSQUE', d, 3);
    push('usr_01', 'DAILY_QURAN', d, 1);
  }
  push('usr_01', 'FRIDAY_PRAYERS', '2026-11-06');
  push('usr_01', 'FRIDAY_PRAYERS', '2026-11-20');
  push('usr_01', 'FRIDAY_SERMON_LIVE', '2026-11-13');
  push('usr_01', 'GENERAL_MEETING', '2026-11-15');
  push('usr_01', 'KEK_FEEDING_TREE', '2026-11-21', 1, 'Winter homeless feeding lead');
  push('usr_01', 'NAMAZ_BEHIND_HUZOOR', '2026-11-22');

  // usr_04 Salman Qureshi (2nd Silver in Nov)
  for (const d of ['2026-11-03', '2026-11-07', '2026-11-11', '2026-11-16', '2026-11-21', '2026-11-25', '2026-11-29']) {
    push('usr_04', 'SALAT_MOSQUE', d, 3);
    push('usr_04', 'DAILY_QURAN', d, 1);
  }
  push('usr_04', 'FRIDAY_PRAYERS', '2026-11-13');
  push('usr_04', 'FRIDAY_PRAYERS', '2026-11-27');
  push('usr_04', 'FRIDAY_SERMON_LIVE', '2026-11-20');
  push('usr_04', 'THIS_WEEK_HUZOOR', '2026-11-08');
  push('usr_04', 'THIS_WEEK_HUZOOR', '2026-11-22');
  push('usr_04', 'GENERAL_MEETING', '2026-11-15');
  push('usr_04', 'DARUL_HIKM', '2026-11-20');
  push('usr_04', 'SEJ_GROUP', '2026-11-14');

  // usr_03 Usman Malik (3rd Bronze in Nov)
  for (const d of ['2026-11-04', '2026-11-09', '2026-11-14', '2026-11-20', '2026-11-26']) {
    push('usr_03', 'SALAT_MOSQUE', d, 2);
    push('usr_03', 'DAILY_QURAN', d, 1);
  }
  push('usr_03', 'FRIDAY_PRAYERS', '2026-11-06');
  push('usr_03', 'KEK_BLOOD_DONATION', '2026-11-18', 1, 'Rotherham blood donor session');
  push('usr_03', 'GENERAL_MEETING', '2026-11-15');
  push('usr_03', 'TALIM_TUESDAY', '2026-11-10');
  push('usr_03', 'MAAL_STANDING_ORDER', '2026-11-05');

  // Other Khuddam in Nov
  for (const d of ['2026-11-05', '2026-11-12', '2026-11-19', '2026-11-26']) {
    push('usr_02', 'SALAT_MOSQUE', d, 2);
    push('usr_02', 'DAILY_QURAN', d, 1);
  }
  push('usr_02', 'GENERAL_MEETING', '2026-11-15');
  push('usr_02', 'WEA_SESSION', '2026-11-22');
  push('usr_05', 'SALAT_CONG_HOME', '2026-11-08', 4);
  push('usr_05', 'TALIM_TUESDAY', '2026-11-17');
  push('usr_06', 'SALAT_MOSQUE', '2026-11-11', 3);
  push('usr_06', 'SEJ_INDIVIDUAL', '2026-11-21');
  push('usr_07', 'SALAT_HOME', '2026-11-16', 5);
  push('usr_08', 'KEK_FEEDING_TREE', '2026-11-21');
  push('usr_09', 'SALAT_MOSQUE', '2026-11-23', 2);
  push('usr_10', 'DARUL_HIKM', '2026-11-27');

  // --- DECEMBER 2026 (2026-12 — ACTIVE MONTH, up to 2026-12-13) ---
  // usr_02 Hamza Tariq (Current 1st in Dec with +100 Qaid Discretionary Award)
  for (const d of ['2026-12-01', '2026-12-03', '2026-12-05', '2026-12-07', '2026-12-09', '2026-12-11']) {
    push('usr_02', 'SALAT_MOSQUE', d, 3, 'Fajr, Maghrib & Isha at Rotherham Mosque');
    push('usr_02', 'DAILY_QURAN', d, 1);
  }
  push('usr_02', 'FRIDAY_PRAYERS', '2026-12-04');
  push('usr_02', 'FRIDAY_PRAYERS', '2026-12-11');
  push('usr_02', 'FRIDAY_SERMON_LIVE', '2026-12-04');
  push('usr_02', 'FRIDAY_SERMON_LIVE', '2026-12-11');
  push('usr_02', 'THIS_WEEK_HUZOOR', '2026-12-06');
  push('usr_02', 'TALIM_TUESDAY', '2026-12-08');
  push('usr_02', 'WEA_SESSION', '2026-12-06', 1, 'Regional Talim & Waqar-e-Amal setup');
  push('usr_02', 'MAAL_STANDING_ORDER', '2026-12-02');

  // usr_01 Bilal Ahmed (Current 2nd in Dec)
  for (const d of ['2026-12-02', '2026-12-04', '2026-12-06', '2026-12-08', '2026-12-10', '2026-12-12']) {
    push('usr_01', 'SALAT_MOSQUE', d, 3, 'Congregational mosque prayers');
    push('usr_01', 'SALAT_HOME', d, 2, 'Remaining daily prayers');
    push('usr_01', 'DAILY_QURAN', d, 1);
  }
  push('usr_01', 'FRIDAY_PRAYERS', '2026-12-04');
  push('usr_01', 'FRIDAY_PRAYERS', '2026-12-11');
  push('usr_01', 'FRIDAY_SERMON_LIVE', '2026-12-11');
  push('usr_01', 'THIS_WEEK_HUZOOR', '2026-12-06');
  push('usr_01', 'MONTHLY_TAHAJJUD', '2026-12-10');
  push('usr_01', 'KEK_FEEDING_TREE', '2026-12-06', 1, 'Clifton winter warmth & food pack');
  push('usr_01', 'DARUL_HIKM', '2026-12-11');
  push('usr_01', 'SEJ_GROUP', '2026-12-12', 1, 'Majlis indoor badminton');

  // usr_03 Usman Malik (Current 3rd in Dec)
  for (const d of ['2026-12-01', '2026-12-04', '2026-12-07', '2026-12-09', '2026-12-11', '2026-12-12']) {
    push('usr_03', 'SALAT_MOSQUE', d, 2);
    push('usr_03', 'SALAT_CONG_HOME', d, 2);
    push('usr_03', 'DAILY_QURAN', d, 1);
  }
  push('usr_03', 'FRIDAY_PRAYERS', '2026-12-04');
  push('usr_03', 'FRIDAY_SERMON_RECORDED', '2026-12-05');
  push('usr_03', 'NAMAZ_BEHIND_HUZOOR', '2026-12-06');
  push('usr_03', 'TALIM_TUESDAY', '2026-12-08');
  push('usr_03', 'SEJ_INDIVIDUAL', '2026-12-05', 1, 'Morning 6km run');
  push('usr_03', 'BOOK_OF_YEAR', '2026-12-10', 1, 'Completed Book of the Year reading');

  // usr_04 Salman Qureshi
  for (const d of ['2026-12-02', '2026-12-05', '2026-12-08', '2026-12-11']) {
    push('usr_04', 'SALAT_MOSQUE', d, 2);
    push('usr_04', 'DAILY_QURAN', d, 1);
  }
  push('usr_04', 'FRIDAY_PRAYERS', '2026-12-11');
  push('usr_04', 'FRIDAY_SERMON_LIVE', '2026-12-11');
  push('usr_04', 'SEJ_GROUP', '2026-12-12');
  push('usr_04', 'KEK_FEEDING_TREE', '2026-12-06');
  push('usr_04', 'THIS_WEEK_HUZOOR', '2026-12-06');

  // usr_05 Zeeshan Butt
  for (const d of ['2026-12-03', '2026-12-06', '2026-12-09', '2026-12-12']) {
    push('usr_05', 'SALAT_CONG_HOME', d, 3);
    push('usr_05', 'DAILY_QURAN', d, 1);
  }
  push('usr_05', 'TALIM_TUESDAY', '2026-12-08');
  push('usr_05', 'WEA_SESSION', '2026-12-06');
  push('usr_05', 'MAAL_PARTICIPATION', '2026-12-04');

  // usr_06 Danish Raza
  for (const d of ['2026-12-02', '2026-12-07', '2026-12-11']) {
    push('usr_06', 'SALAT_MOSQUE', d, 2);
    push('usr_06', 'DAILY_QURAN', d, 1);
  }
  push('usr_06', 'FRIDAY_PRAYERS', '2026-12-11');
  push('usr_06', 'DARUL_HIKM', '2026-12-11');

  // usr_07 Farhan Mahmood
  for (const d of ['2026-12-04', '2026-12-08', '2026-12-12']) {
    push('usr_07', 'SALAT_HOME', d, 4);
    push('usr_07', 'DAILY_QURAN', d, 1);
  }
  push('usr_07', 'SEJ_INDIVIDUAL', '2026-12-09', 1, 'Cycling along Rother Valley');

  // usr_08 Adeel Hussain
  push('usr_08', 'SALAT_MOSQUE', '2026-12-06', 2);
  push('usr_08', 'SALAT_HOME', '2026-12-10', 3);
  push('usr_08', 'KEK_FEEDING_TREE', '2026-12-06');

  // usr_09 Kamran Chaudhary
  push('usr_09', 'SALAT_CONG_HOME', '2026-12-05', 2);
  push('usr_09', 'WEA_SESSION', '2026-12-06');

  // usr_10 Tariq Mahmood
  push('usr_10', 'SALAT_MOSQUE', '2026-12-10', 3, 'Fajr, Maghrib & Isha at Mosque');
  push('usr_10', 'DAILY_QURAN', '2026-12-10', 1);
  push('usr_10', 'FRIDAY_PRAYERS', '2026-12-11');

  return logs;
}

const SEED_AWARDS: DiscretionaryAward[] = [
  // Discretionary Point Awards (100 pts & 20 pts)
  {
    id: 'awd_101',
    userId: 'usr_04',
    awardType: 'DISCRETIONARY_20',
    badgeCategory: null,
    points: 20,
    reason: 'Organised Majlis Rotherham Peak District SeJ cycling & hiking day with 9 Khuddam.',
    awardDate: '2026-09-21',
    monthKey: '2026-09',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-09-21T18:00:00Z',
  },
  {
    id: 'awd_102',
    userId: 'usr_03',
    awardType: 'DISCRETIONARY_20',
    badgeCategory: null,
    points: 20,
    reason: 'Coordinated weekly elderly community transport rota for Jumuah prayers across Wickersley.',
    awardDate: '2026-10-19',
    monthKey: '2026-10',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-10-19T19:10:00Z',
  },
  {
    id: 'awd_103',
    userId: 'usr_01',
    awardType: 'DISCRETIONARY_100',
    badgeCategory: null,
    points: 100,
    reason: 'Led Rotherham winter homeless feeding drive and coordinated 12 Khuddam volunteers.',
    awardDate: '2026-11-22',
    monthKey: '2026-11',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-11-22T20:00:00Z',
  },
  {
    id: 'awd_104',
    userId: 'usr_02',
    awardType: 'DISCRETIONARY_100',
    badgeCategory: null,
    points: 100,
    reason: 'Spearheaded regional Talim syllabus preparation and Rotherham centre Waqar-e-Amal setup.',
    awardDate: '2026-12-07',
    monthKey: '2026-12',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-12-07T18:30:00Z',
  },

  // Outstanding Participation Recognitions (0 pts honorary badges)
  {
    id: 'awd_201',
    userId: 'usr_01',
    awardType: 'RECOGNITION',
    badgeCategory: 'Khidmat-e-Khalq (Charity & Service)',
    points: 0,
    reason: 'Consistent leadership in Rotherham homeless feeding and NHS blood donation drives.',
    awardDate: '2026-09-28',
    monthKey: '2026-09',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-09-28T17:00:00Z',
  },
  {
    id: 'awd_202',
    userId: 'usr_02',
    awardType: 'RECOGNITION',
    badgeCategory: 'Salat & Tarbiyyat Consistency',
    points: 0,
    reason: 'Exemplary Fajr congregation attendance at Rotherham mosque throughout September and October.',
    awardDate: '2026-10-30',
    monthKey: '2026-10',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-10-30T19:00:00Z',
  },
  {
    id: 'awd_203',
    userId: 'usr_04',
    awardType: 'RECOGNITION',
    badgeCategory: 'Talim Excellence',
    points: 0,
    reason: 'Completed Book of the Year and maintained high attendance at Tuesday & Darul Hikm classes.',
    awardDate: '2026-11-24',
    monthKey: '2026-11',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-11-24T18:15:00Z',
  },
  {
    id: 'awd_204',
    userId: 'usr_05',
    awardType: 'RECOGNITION',
    badgeCategory: 'Waqar-e-Amal & Brotherhood',
    points: 0,
    reason: 'Always first to arrive for Waqar-e-Amal maintenance and assisting visiting Khuddam.',
    awardDate: '2026-12-06',
    monthKey: '2026-12',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-12-06T16:45:00Z',
  },
  {
    id: 'awd_205',
    userId: 'usr_03',
    awardType: 'RECOGNITION',
    badgeCategory: 'Outstanding Overall Effort',
    points: 0,
    reason: 'Balanced Salat, Blood Donation, and Maal commitments consistently across the quarter.',
    awardDate: '2026-11-29',
    monthKey: '2026-11',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-11-29T18:00:00Z',
  },

  // Historical Monthly Medal Awards (Sep, Oct, Nov 2026)
  // Sep 2026: 1st usr_02, 2nd usr_01, 3rd usr_04
  {
    id: 'awd_301',
    userId: 'usr_02',
    awardType: 'MONTHLY_GOLD',
    badgeCategory: null,
    points: 0,
    reason: '1st Place — September 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-10-01',
    monthKey: '2026-09',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'awd_302',
    userId: 'usr_01',
    awardType: 'MONTHLY_SILVER',
    badgeCategory: null,
    points: 0,
    reason: '2nd Place — September 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-10-01',
    monthKey: '2026-09',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'awd_303',
    userId: 'usr_04',
    awardType: 'MONTHLY_BRONZE',
    badgeCategory: null,
    points: 0,
    reason: '3rd Place — September 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-10-01',
    monthKey: '2026-09',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-10-01T09:00:00Z',
  },
  // Oct 2026: 1st usr_01 (Gold), Tied 2nd usr_02 & usr_03 (Silver - Tied), no Bronze
  {
    id: 'awd_304',
    userId: 'usr_01',
    awardType: 'MONTHLY_GOLD',
    badgeCategory: null,
    points: 0,
    reason: '1st Place — October 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-11-01',
    monthKey: '2026-10',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-11-01T09:00:00Z',
  },
  {
    id: 'awd_305',
    userId: 'usr_02',
    awardType: 'MONTHLY_SILVER',
    badgeCategory: null,
    points: 0,
    reason: '2nd Place (Tied) — October 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-11-01',
    monthKey: '2026-10',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-11-01T09:00:00Z',
  },
  {
    id: 'awd_306',
    userId: 'usr_03',
    awardType: 'MONTHLY_SILVER',
    badgeCategory: null,
    points: 0,
    reason: '2nd Place (Tied) — October 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-11-01',
    monthKey: '2026-10',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-11-01T09:00:00Z',
  },
  // Nov 2026: 1st usr_01, 2nd usr_04, 3rd usr_03
  {
    id: 'awd_307',
    userId: 'usr_01',
    awardType: 'MONTHLY_GOLD',
    badgeCategory: null,
    points: 0,
    reason: '1st Place — November 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-12-01',
    monthKey: '2026-11',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 'awd_308',
    userId: 'usr_04',
    awardType: 'MONTHLY_SILVER',
    badgeCategory: null,
    points: 0,
    reason: '2nd Place — November 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-12-01',
    monthKey: '2026-11',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 'awd_309',
    userId: 'usr_03',
    awardType: 'MONTHLY_BRONZE',
    badgeCategory: null,
    points: 0,
    reason: '3rd Place — November 2026 Monthly Tarbiyyat Competition.',
    awardDate: '2026-12-01',
    monthKey: '2026-11',
    awardedBy: 'usr_qaid_01',
    createdAt: '2026-12-01T09:00:00Z',
  },
];

const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud_01',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'APPROVE_USER',
    targetId: 'usr_08',
    summary: 'Approved Khadim registration for Adeel Hussain (Eastwood, Rotherham).',
    timestamp: '2026-09-02T11:30:00Z',
  },
  {
    id: 'aud_02',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'APPROVE_USER',
    targetId: 'usr_09',
    summary: 'Approved Khadim registration for Kamran Chaudhary (Moorgate, Rotherham).',
    timestamp: '2026-09-04T16:40:00Z',
  },
  {
    id: 'aud_03',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'APPROVE_USER',
    targetId: 'usr_10',
    summary: 'Approved Khadim registration for Tariq Mahmood (Clifton, Rotherham).',
    timestamp: '2026-09-05T14:30:00Z',
  },
  {
    id: 'aud_04',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'AWARD_DISCRETIONARY_20',
    targetId: 'usr_04',
    summary: 'Awarded 20 discretionary points to Salman Qureshi for SeJ cycling & hiking event.',
    timestamp: '2026-09-21T18:00:00Z',
  },
  {
    id: 'aud_05',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'ISSUE_RECOGNITION',
    targetId: 'usr_01',
    summary: 'Issued Khidmat-e-Khalq recognition badge to Bilal Ahmed.',
    timestamp: '2026-09-28T17:00:00Z',
  },
  {
    id: 'aud_06',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'FINALISE_MONTH',
    targetId: '2026-09',
    summary: 'Finalised September 2026 competition: Gold (Hamza Tariq), Silver (Bilal Ahmed), Bronze (Salman Qureshi).',
    timestamp: '2026-10-01T09:00:00Z',
  },
  {
    id: 'aud_07',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'AWARD_DISCRETIONARY_20',
    targetId: 'usr_03',
    summary: 'Awarded 20 discretionary points to Usman Malik for Jumuah transport coordination.',
    timestamp: '2026-10-19T19:10:00Z',
  },
  {
    id: 'aud_08',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'ISSUE_RECOGNITION',
    targetId: 'usr_02',
    summary: 'Issued Salat & Tarbiyyat Consistency recognition badge to Hamza Tariq.',
    timestamp: '2026-10-30T19:00:00Z',
  },
  {
    id: 'aud_09',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'FINALISE_MONTH',
    targetId: '2026-10',
    summary: 'Finalised October 2026 competition: Gold (Bilal Ahmed), Silver Tied (Hamza Tariq & Usman Malik).',
    timestamp: '2026-11-01T09:00:00Z',
  },
  {
    id: 'aud_10',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'AWARD_DISCRETIONARY_100',
    targetId: 'usr_01',
    summary: 'Awarded 100 discretionary points to Bilal Ahmed for winter homeless feeding drive leadership.',
    timestamp: '2026-11-22T20:00:00Z',
  },
  {
    id: 'aud_11',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'ISSUE_RECOGNITION',
    targetId: 'usr_04',
    summary: 'Issued Talim Excellence recognition badge to Salman Qureshi.',
    timestamp: '2026-11-24T18:15:00Z',
  },
  {
    id: 'aud_12',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'ISSUE_RECOGNITION',
    targetId: 'usr_03',
    summary: 'Issued Outstanding Overall Effort recognition badge to Usman Malik.',
    timestamp: '2026-11-29T18:00:00Z',
  },
  {
    id: 'aud_13',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'FINALISE_MONTH',
    targetId: '2026-11',
    summary: 'Finalised November 2026 competition: Gold (Bilal Ahmed), Silver (Salman Qureshi), Bronze (Usman Malik).',
    timestamp: '2026-12-01T09:00:00Z',
  },
  {
    id: 'aud_14',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'ISSUE_RECOGNITION',
    targetId: 'usr_05',
    summary: 'Issued Waqar-e-Amal & Brotherhood recognition badge to Zeeshan Butt.',
    timestamp: '2026-12-06T16:45:00Z',
  },
  {
    id: 'aud_15',
    actorId: 'usr_qaid_01',
    actorRole: 'QAID',
    action: 'AWARD_DISCRETIONARY_100',
    targetId: 'usr_02',
    summary: 'Awarded 100 discretionary points to Hamza Tariq for regional Talim & Waqar-e-Amal setup.',
    timestamp: '2026-12-07T18:30:00Z',
  },
  {
    id: 'aud_16',
    actorId: 'usr_p01',
    actorRole: 'KHADIM',
    action: 'REGISTER_USER',
    targetId: 'usr_p01',
    summary: 'New registration submitted by Saad Nadeem (Eastwood, Rotherham) — awaiting Qaid approval.',
    timestamp: '2026-12-10T18:20:00Z',
  },
  {
    id: 'aud_17',
    actorId: 'usr_p02',
    actorRole: 'KHADIM',
    action: 'REGISTER_USER',
    targetId: 'usr_p02',
    summary: 'New registration submitted by Yusuf Rashid (Wickersley, Rotherham) — awaiting Qaid approval.',
    timestamp: '2026-12-11T11:05:00Z',
  },
  {
    id: 'aud_18',
    actorId: 'usr_p03',
    actorRole: 'KHADIM',
    action: 'REGISTER_USER',
    targetId: 'usr_p03',
    summary: 'New registration submitted by Hassan Javed (Moorgate, Rotherham) — awaiting Qaid approval.',
    timestamp: '2026-12-12T15:40:00Z',
  },
];

const SEED_MONTHLY_STANDINGS: MonthlyStandingSnapshot[] = [
  {
    id: 'std_2026_09',
    monthKey: '2026-09',
    status: 'CLOSED',
    finalisedAt: '2026-10-01T09:00:00Z',
    rankings: [],
  },
  {
    id: 'std_2026_10',
    monthKey: '2026-10',
    status: 'CLOSED',
    finalisedAt: '2026-11-01T09:00:00Z',
    rankings: [],
  },
  {
    id: 'std_2026_11',
    monthKey: '2026-11',
    status: 'CLOSED',
    finalisedAt: '2026-12-01T09:00:00Z',
    rankings: [],
  },
  {
    id: 'std_2026_12',
    monthKey: '2026-12',
    status: 'ACTIVE',
    rankings: [],
  },
];

export function createInitialSeedState(): DatabaseState {
  return {
    activeMonthKey: ACTIVE_MONTH_KEY,
    users: JSON.parse(JSON.stringify(SEED_USERS)),
    activityLogs: generateSeedLogs(),
    discretionaryAwards: JSON.parse(JSON.stringify(SEED_AWARDS)),
    monthlyStandings: JSON.parse(JSON.stringify(SEED_MONTHLY_STANDINGS)),
    auditLogs: JSON.parse(JSON.stringify(SEED_AUDIT_LOGS)),
  };
}

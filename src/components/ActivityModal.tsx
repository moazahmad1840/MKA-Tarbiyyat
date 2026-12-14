import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ACTIVITY_CATEGORIES, ACTIVITY_RULES, CATEGORY_META, RULE_BY_CODE } from '../data/rules';
import { formatPoints, getDailySalatCount, validateActivityEntry } from '../services/scoringEngine';
import { ActivityCategory, ActivityLog, DatabaseState, User } from '../types/tarbiyyat';

interface ActivityModalProps {
  open: boolean;
  state: DatabaseState;
  actor: User;
  targetUserId: string;
  editingLog?: ActivityLog | null;
  defaultDate: string;
  onClose: () => void;
  onSubmit: (payload: {
    activityCode: string;
    quantity: number;
    activityDate: string;
    notes?: string;
  }) => Promise<void> | void;
}

export function ActivityModal({
  open,
  state,
  actor,
  targetUserId,
  editingLog,
  defaultDate,
  onClose,
  onSubmit,
}: ActivityModalProps) {
  const [category, setCategory] = useState<ActivityCategory>('TARBIYYAT_SALAT');
  const [activityCode, setActivityCode] = useState<string>('SALAT_MOSQUE');
  const [quantity, setQuantity] = useState<number>(1);
  const [activityDate, setActivityDate] = useState<string>(defaultDate);
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    if (editingLog) {
      setCategory(editingLog.category);
      setActivityCode(editingLog.activityCode);
      setQuantity(editingLog.quantity);
      setActivityDate(editingLog.activityDate);
      setNotes(editingLog.notes || '');
    } else {
      setCategory('TARBIYYAT_SALAT');
      setActivityCode('SALAT_MOSQUE');
      setQuantity(1);
      setActivityDate(defaultDate);
      setNotes('');
    }
  }, [open, editingLog, defaultDate]);

  if (!open) return null;

  const rulesInCategory = ACTIVITY_RULES.filter((r) => r.category === category);
  const selectedRule = RULE_BY_CODE[activityCode] || rulesInCategory[0];
  const effectiveQty = selectedRule.allowQuantity ? quantity : 1;
  const previewPoints = Math.round(selectedRule.points * effectiveQty * 2) / 2;

  const isSalat = ['SALAT_HOME', 'SALAT_CONG_HOME', 'SALAT_MOSQUE'].includes(selectedRule.code);
  const existingSalatOnDate = getDailySalatCount(
    {
      ...state,
      activityLogs: editingLog
        ? state.activityLogs.filter((l) => l.id !== editingLog.id)
        : state.activityLogs,
    },
    targetUserId,
    activityDate
  );

  const liveValidation = validateActivityEntry({
    state,
    actor,
    userId: targetUserId,
    activityCode: selectedRule.code,
    quantity: effectiveQty,
    activityDate,
    editingLogId: editingLog?.id,
  });

  const handleCategoryChange = (nextCat: ActivityCategory) => {
    setCategory(nextCat);
    const first = ACTIVITY_RULES.find((r) => r.category === nextCat);
    if (first) {
      setActivityCode(first.code);
      setQuantity(1);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveValidation.valid || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmit({
        activityCode: selectedRule.code,
        quantity: effectiveQty,
        activityDate,
        notes: notes.trim() || undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Restrict Khuddam date picker to active competition month
  const minDate = actor.role === 'QAID' ? undefined : `${state.activeMonthKey}-01`;
  const maxDate = actor.role === 'QAID' ? undefined : `${state.activeMonthKey}-31`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="activity-modal-title" className="text-lg font-bold text-slate-900">
              {editingLog ? 'Edit Activity Entry' : 'Log Tarbiyyat Activity'}
            </h2>
            <p className="text-xs text-slate-500">
              Official MKA Rotherham scoring rules apply automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 px-6 py-5">
          {/* Category selector */}
          <div>
            <label htmlFor="act-category" className="block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              id="act-category"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as ActivityCategory)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {ACTIVITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>

          {/* Activity selector */}
          <div>
            <label htmlFor="act-rule" className="block text-xs font-semibold text-slate-700">
              Activity & Scoring Variant
            </label>
            <select
              id="act-rule"
              value={selectedRule.code}
              onChange={(e) => {
                setActivityCode(e.target.value);
                setQuantity(1);
              }}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {rulesInCategory.map((rule) => (
                <option key={rule.code} value={rule.code}>
                  {rule.name} — {rule.variant} ({formatPoints(rule.points)} pts)
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              Rule: {selectedRule.frequencyRule}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Date Picker */}
            <div>
              <label htmlFor="act-date" className="block text-xs font-semibold text-slate-700">
                Activity Date
              </label>
              <input
                id="act-date"
                type="date"
                required
                min={minDate}
                max={maxDate}
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            {/* Quantity (for Daily Salat) or Points Preview */}
            {selectedRule.allowQuantity ? (
              <div>
                <label htmlFor="act-qty" className="block text-xs font-semibold text-slate-700">
                  Number of Prayers ({5 - existingSalatOnDate} remaining today)
                </label>
                <select
                  id="act-qty"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'prayer' : 'prayers'} (+{formatPoints(n * selectedRule.points)} pts)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <span className="block text-xs font-semibold text-slate-700">Points Earned</span>
                <div className="mt-1.5 flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3">
                  <span className="text-xs text-slate-500">Fixed rule value</span>
                  <span className="font-mono text-sm font-bold tabular-nums text-emerald-800">
                    +{formatPoints(previewPoints)} pts
                  </span>
                </div>
              </div>
            )}
          </div>

          {isSalat && (
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <span>Daily Salat cap for {activityDate}</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {existingSalatOnDate} / 5 logged
              </span>
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="act-notes" className="block text-xs font-semibold text-slate-700">
              Short Note (Optional)
            </label>
            <input
              id="act-notes"
              type="text"
              maxLength={140}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Clifton Mosque Fajr & Maghrib, or Book title"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          {/* Live validation feedback */}
          {!liveValidation.valid && liveValidation.error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{liveValidation.error}</span>
            </div>
          )}

          {liveValidation.valid && liveValidation.warning && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>{liveValidation.warning}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div className="text-xs text-slate-600">
              Total Credit:{' '}
              <span className="font-mono text-sm font-bold tabular-nums text-emerald-800">
                +{formatPoints(previewPoints)} pts
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!liveValidation.valid || isSubmitting}
                className="h-10 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isSubmitting ? 'Saving...' : editingLog ? 'Save Changes' : 'Log Activity'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

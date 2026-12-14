import { AlertCircle, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMonthLabel, RECOGNITION_CATEGORIES } from '../data/rules';
import { RecognitionCategory, User } from '../types/tarbiyyat';

interface DiscretionaryAwardModalProps {
  open: boolean;
  approvedKhuddam: User[];
  defaultUserId?: string;
  defaultTier?: 'DISCRETIONARY_100' | 'DISCRETIONARY_20';
  defaultDate: string;
  onClose: () => void;
  onSubmit: (payload: {
    userId: string;
    tier: 'DISCRETIONARY_100' | 'DISCRETIONARY_20';
    reason: string;
    awardDate: string;
  }) => Promise<void> | void;
}

export function DiscretionaryAwardModal({
  open,
  approvedKhuddam,
  defaultUserId,
  defaultTier = 'DISCRETIONARY_100',
  defaultDate,
  onClose,
  onSubmit,
}: DiscretionaryAwardModalProps) {
  const [userId, setUserId] = useState<string>('');
  const [tier, setTier] = useState<'DISCRETIONARY_100' | 'DISCRETIONARY_20'>(defaultTier);
  const [reason, setReason] = useState<string>('');
  const [awardDate, setAwardDate] = useState<string>(defaultDate);
  const [error, setError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setUserId(defaultUserId || approvedKhuddam[0]?.id || '');
    setTier(defaultTier);
    setReason('');
    setAwardDate(defaultDate);
    setError('');
  }, [open, defaultUserId, defaultTier, defaultDate, approvedKhuddam]);

  if (!open) return null;

  const impactMonth = awardDate ? formatMonthLabel(awardDate.slice(0, 7)) : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!userId) {
      setError('Please select a recipient Khadim.');
      return;
    }
    if (reason.trim().length < 10) {
      setError('Please enter a citation / reason of at least 10 characters.');
      return;
    }
    if (!awardDate) {
      setError('Please select an award date.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({ userId, tier, reason: reason.trim(), awardDate });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="discretionary-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 id="discretionary-modal-title" className="text-lg font-bold text-slate-900">
                Award Discretionary Points
              </h2>
              <p className="text-xs text-slate-500">
                Qaid-only points award recorded directly to the Awards Ledger.
              </p>
            </div>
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

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label htmlFor="awd-recipient" className="block text-xs font-semibold text-slate-700">
              Recipient Khadim
            </label>
            <select
              id="awd-recipient"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              {approvedKhuddam.length === 0 ? (
                <option value="">No approved Khuddam yet</option>
              ) : (
                approvedKhuddam.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.fullName} {k.area ? `(${k.area})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">Award Tier</span>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTier('DISCRETIONARY_100')}
                className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                  tier === 'DISCRETIONARY_100'
                    ? 'border-blue-700 bg-blue-50/60 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono text-sm font-bold text-blue-800">+100 Points</span>
                <span className="mt-0.5 text-xs text-slate-600">Qaid Discretionary Award</span>
              </button>
              <button
                type="button"
                onClick={() => setTier('DISCRETIONARY_20')}
                className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                  tier === 'DISCRETIONARY_20'
                    ? 'border-blue-700 bg-blue-50/60 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono text-sm font-bold text-sky-800">+20 Points</span>
                <span className="mt-0.5 text-xs text-slate-600">Standard Qaid Discretion</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="awd-date" className="block text-xs font-semibold text-slate-700">
              Award Date
            </label>
            <input
              id="awd-date"
              type="date"
              required
              value={awardDate}
              onChange={(e) => setAwardDate(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
            />
            {impactMonth && (
              <p className="mt-1 text-xs text-slate-500">
                Points will credit the <span className="font-medium text-slate-700">{impactMonth}</span> competition month and cumulative total.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="awd-reason" className="block text-xs font-semibold text-slate-700">
              Reason / Citation (Required, min 10 characters)
            </label>
            <textarea
              id="awd-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Led Rotherham winter homeless feeding drive and coordinated 12 Khuddam volunteers."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSubmitting
                ? 'Recording Award...'
                : `Confirm Award (+${tier === 'DISCRETIONARY_100' ? 100 : 20} pts)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RecognitionModalProps {
  open: boolean;
  approvedKhuddam: User[];
  defaultUserId?: string;
  defaultDate: string;
  onClose: () => void;
  onSubmit: (payload: {
    userId: string;
    badgeCategory: RecognitionCategory;
    reason: string;
    awardDate: string;
  }) => Promise<void> | void;
}

export function RecognitionModal({
  open,
  approvedKhuddam,
  defaultUserId,
  defaultDate,
  onClose,
  onSubmit,
}: RecognitionModalProps) {
  const [userId, setUserId] = useState<string>('');
  const [badgeCategory, setBadgeCategory] = useState<RecognitionCategory>(RECOGNITION_CATEGORIES[0]);
  const [reason, setReason] = useState<string>('');
  const [awardDate, setAwardDate] = useState<string>(defaultDate);
  const [error, setError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setUserId(defaultUserId || approvedKhuddam[0]?.id || '');
    setBadgeCategory(RECOGNITION_CATEGORIES[0]);
    setReason('');
    setAwardDate(defaultDate);
    setError('');
  }, [open, defaultUserId, defaultDate, approvedKhuddam]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!userId) {
      setError('Please select a Khadim.');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Please enter a recognition note of at least 5 characters.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({ userId, badgeCategory, reason: reason.trim(), awardDate });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rec-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 id="rec-modal-title" className="text-lg font-bold text-slate-900">
                Recognise Outstanding Participation
              </h2>
              <p className="text-xs text-slate-500">
                Issues an honorary badge and citation to the Khadim profile & Majlis feed.
              </p>
            </div>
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

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label htmlFor="rec-recipient" className="block text-xs font-semibold text-slate-700">
              Select Khadim
            </label>
            <select
              id="rec-recipient"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {approvedKhuddam.length === 0 ? (
                <option value="">No approved Khuddam yet</option>
              ) : (
                approvedKhuddam.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.fullName} {k.area ? `(${k.area})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="rec-category" className="block text-xs font-semibold text-slate-700">
              Recognition Category
            </label>
            <select
              id="rec-category"
              value={badgeCategory}
              onChange={(e) => setBadgeCategory(e.target.value as RecognitionCategory)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {RECOGNITION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rec-date" className="block text-xs font-semibold text-slate-700">
              Recognition Date
            </label>
            <input
              id="rec-date"
              type="date"
              required
              value={awardDate}
              onChange={(e) => setAwardDate(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="rec-note" className="block text-xs font-semibold text-slate-700">
              Recognition Note / Citation
            </label>
            <textarea
              id="rec-note"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Exemplary Fajr congregation consistency and community service."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSubmitting ? 'Publishing...' : 'Publish Recognition'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

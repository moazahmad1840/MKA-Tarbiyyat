import { AlertCircle, Clock, ShieldAlert, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { formatShortDate, ROTHERHAM_AREAS } from '../../data/rules';
import { User } from '../../types/tarbiyyat';
import { StatusMarker } from '../ui/Badges';

interface RegistrationViewProps {
  onRegister: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
  }) => void;
  onSwitchToQaid: () => void;
}

export function RegistrationView({ onRegister, onSwitchToQaid }: RegistrationViewProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(ROTHERHAM_AREAS[0]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      onRegister({
        fullName,
        email,
        phone,
        area,
        password,
      });
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit registration.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Khadim Registration</h1>
              <p className="text-xs text-slate-500">
                Join the MKA Rotherham Tarbiyyat Management Platform
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Omar Farooq"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="omar.farooq@mkarotherham.org.uk"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700">
                  Phone Number (Optional)
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07700 900456"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-area" className="block text-xs font-semibold text-slate-700">
                  Rotherham Neighbourhood (Optional)
                </label>
                <select
                  id="reg-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  {ROTHERHAM_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                  <option value="Other, Rotherham">Other, Rotherham</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
                Password *
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters (simulated for prototype)"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="submit"
                className="h-10 rounded-lg bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
              >
                Submit Registration
              </button>
            </div>
          </form>
        </div>

        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">How Onboarding Works</h2>
            <ol className="mt-3 space-y-3 text-sm text-slate-600">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                  1
                </span>
                <span>Submit your Rotherham Majlis details via the registration form.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                  2
                </span>
                <span>
                  Your account starts in <strong className="font-semibold text-slate-800">Pending Approval</strong> status and stays off leaderboards until verified.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                  3
                </span>
                <span>
                  Once approved by the Qaid, you can log daily Salat, Talim, SeJ, WeA, and KeK entries with automatic point calculation.
                </span>
              </li>
            </ol>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                Testing the approval flow? Submit a registration, then switch directly to the Qaid console to approve it.
              </p>
              <button
                type="button"
                onClick={onSwitchToQaid}
                className="mt-3 h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Open Qaid Approvals Queue
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

interface PendingApprovalScreenProps {
  user: User;
  onSwitchToQaid: () => void;
  onSelectAnotherUser: () => void;
}

export function PendingApprovalScreen({
  user,
  onSwitchToQaid,
  onSelectAnotherUser,
}: PendingApprovalScreenProps) {
  const isRejected = user.status === 'REJECTED';

  return (
    <div className="mx-auto max-w-xl py-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 text-center">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${
            isRejected ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {isRejected ? <ShieldAlert className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
        </div>

        <div className="mt-4 flex justify-center">
          <StatusMarker status={user.status} />
        </div>

        <h1 className="mt-3 text-xl font-bold text-slate-900">
          {isRejected
            ? 'Registration Declined'
            : 'Account Pending Qaid Approval'}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isRejected ? (
            <>
              The registration for <strong className="text-slate-900">{user.fullName}</strong> was declined by the Qaid.
              {user.rejectionNote ? ` Note: "${user.rejectionNote}"` : ''}
            </>
          ) : (
            <>
              Welcome, <strong className="text-slate-900">{user.fullName}</strong>. Your MKA Rotherham account is awaiting verification by the Qaid Majlis. Until approved, activity logging and leaderboards remain restricted.
            </>
          )}
        </p>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs text-slate-600 space-y-1">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Email / Username</span>
            <span className="font-medium text-slate-800">{user.email}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Neighbourhood</span>
            <span className="font-medium text-slate-800">{user.area || 'Rotherham'}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Submitted</span>
            <span className="font-medium tabular-nums text-slate-800">
              {formatShortDate(user.createdAt)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSwitchToQaid}
            className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            Switch to Qaid View to Approve
          </button>
          <button
            type="button"
            onClick={onSelectAnotherUser}
            className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            View Approved Khadim Demo
          </button>
        </div>
      </div>
    </div>
  );
}

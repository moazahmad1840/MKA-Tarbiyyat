import { AlertCircle, Clock, LogIn, ShieldAlert, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { formatMonthLabel, formatShortDate, ROTHERHAM_AREAS } from '../../data/rules';
import { User } from '../../types/tarbiyyat';
import { StatusMarker } from '../ui/Badges';

interface AuthPortalViewProps {
  activeMonthKey: string;
  onSignIn: (email: string, password: string) => Promise<void> | void;
  onRegister: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    area?: string;
    password: string;
  }) => Promise<void> | void;
}

export function AuthPortalView({
  activeMonthKey,
  onSignIn,
  onRegister,
}: AuthPortalViewProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');

  // Sign-In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Registration state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(ROTHERHAM_AREAS[0]);
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSigningIn) return;
    setLoginError('');
    setIsSigningIn(true);
    try {
      await onSignIn(loginEmail, loginPassword);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegistering) return;
    setRegError('');
    setIsRegistering(true);
    try {
      await onRegister({
        fullName,
        email: regEmail,
        phone,
        area,
        password: regPassword,
      });
      setFullName('');
      setRegEmail('');
      setPhone('');
      setRegPassword('');
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Unable to submit registration.');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold text-emerald-800">
            Majlis Khuddam-ul-Ahmadiyya · Rotherham
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Tarbiyyat Management Platform
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Active Competition Period: {formatMonthLabel(activeMonthKey)}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setLoginError('');
                }}
                className={`flex h-9 items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setRegError('');
                }}
                className={`flex h-9 items-center justify-center gap-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Register as Khadim</span>
              </button>
            </div>

            {mode === 'signin' ? (
              <form onSubmit={handleSignInSubmit} className="mt-5 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Member Sign In</h2>
                  <p className="text-xs text-slate-500">
                    Sign in with your registered email address and password.
                  </p>
                </div>

                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                {loginError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="h-10 w-full rounded-lg bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSigningIn ? 'Signing In...' : 'Sign In'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Khadim Registration</h2>
                  <p className="text-xs text-slate-500">
                    Create your account to participate in MKA Rotherham Tarbiyyat tracking.
                  </p>
                </div>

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
                    placeholder="Enter your full name"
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
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="your.email@example.com"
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
                      placeholder="07700 900000"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-area" className="block text-xs font-semibold text-slate-700">
                      Rotherham Neighbourhood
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
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 4 characters"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                {regError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={isRegistering}
                    className="h-10 w-full rounded-lg bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRegistering ? 'Submitting Registration...' : 'Submit Registration'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">How Participation Works</h2>
            <ol className="mt-3 space-y-3 text-sm text-slate-600">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                  1
                </span>
                <span>Register your MKA Rotherham account with your email and neighbourhood.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                  2
                </span>
                <span>
                  New registrations are reviewed and approved by the Qaid Majlis (<strong className="font-semibold text-slate-800">Ihtisham Umair</strong>).
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                  3
                </span>
                <span>
                  Once approved, log daily Salat, Quran recitation, Talim, SeJ, WeA, KeK, and Maal activities with automatic point calculation.
                </span>
              </li>
            </ol>
          </aside>
        </div>
      </div>
    </div>
  );
}

interface PendingApprovalScreenProps {
  user: User;
  onSignOut: () => void;
}

export function PendingApprovalScreen({ user, onSignOut }: PendingApprovalScreenProps) {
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
          {isRejected ? 'Registration Declined' : 'Account Pending Qaid Approval'}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isRejected ? (
            <>
              The registration for <strong className="text-slate-900">{user.fullName}</strong> was declined by the Qaid.
              {user.rejectionNote ? ` Note: "${user.rejectionNote}"` : ''}
            </>
          ) : (
            <>
              Assalamu Alaikum, <strong className="text-slate-900">{user.fullName}</strong>. Your MKA Rotherham account is awaiting verification by the Qaid Majlis (Ihtisham Umair). Until approved, activity logging and leaderboards remain restricted.
            </>
          )}
        </p>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs text-slate-600 space-y-1">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Email</span>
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

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onSignOut}
            className="h-10 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

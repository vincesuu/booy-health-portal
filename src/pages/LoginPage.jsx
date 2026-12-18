import { useState } from 'react';
import {
  ArrowRight,
  HelpCircle,
  Lock,
  Mail,
  UserCheck,
  X,
} from 'lucide-react';
import PrivacyNotice from '../components/PrivacyNotice';
import ThemeToggle from '../components/ThemeToggle';
import BooyLogo from '../components/BooyLogo';

const ROLE_DEFAULTS = {
  BHW: {
    email: 'elena.oclarit@booyhealth.ph',
    label: 'Barangay Health Worker (BHW Elena Oclarit)',
  },
  Admin: {
    email: 'lourdes.bagares@booyhealth.ph',
    label: 'Midwife / Admin (Lourdes Bagares)',
  },
};

export default function LoginPage({ onLogin, darkMode, onToggleDarkMode }) {
  const [role, setRole] = useState('BHW');
  const [email, setEmail] = useState(ROLE_DEFAULTS.BHW.email);
  const [password, setPassword] = useState('BooyPortal2026!');
  const [showForgot, setShowForgot] = useState(false);
  const [forgotContact, setForgotContact] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setEmail(ROLE_DEFAULTS[selectedRole].email);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      await onLogin({ role, email: email.trim(), password });
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!forgotContact.trim()) return;
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] dark:bg-[#0B1220] px-4 py-6 sm:px-6">
      {/* Top utility bar */}
      <div className="max-w-5xl w-full mx-auto flex flex-wrap gap-4 items-center justify-between">
        <BooyLogo subtitle="BHW & Admin Staff Portal" />

        <ThemeToggle darkMode={darkMode} onToggle={onToggleDarkMode} showLabel />
      </div>

      {/* Main Bento Login Grid */}
      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Informational Card */}
        <section className="lg:col-span-5 solid-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#14B8A6]/12 text-[#0F766E] dark:text-teal-300 border border-[#14B8A6]/25">
              <UserCheck className="w-3.5 h-3.5" />
              Puroks 1–7 Community Scheduling
            </span>
            <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight leading-snug">
              Simple, organized clinic visits for Barangay Booy.
            </h1>
            <p className="mt-3 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Book barangay health center slots, track attendance across Puroks 1–7, and coordinate
              BHW reminders without long waiting lines.
            </p>

            <div className="mt-6 space-y-3">
              {[
                'Appointment booking for General Consultation, Prenatal/Maternal, Immunization & Follow-up',
                'Live slot capacity monitoring and assisted walk-in desk support',
                'Reference-only no-show risk flags to help BHWs prioritize reminders',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-xs text-[#0F172A] dark:text-slate-300">
                  <span className="w-5 h-5 rounded-full bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5 font-bold">
                    ✓
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8"><PrivacyNotice /></div>
        </section>

        {/* Right Sign-in Form Card */}
        <section className="lg:col-span-7 solid-card p-6 sm:p-8 flex flex-col justify-center">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
              Staff Sign In
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Sign in as a Barangay Health Worker or Admin to manage scheduling.
            </p>
          </div>

          {/* Role Selector */}
          <div className="mt-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2">
              Select Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['BHW', 'Admin']).map((r) => {
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleSelect(r)}
                    className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-sm font-bold transition ${
                      active
                        ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#64748B] dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
              Preview account: <strong className="text-[#0F172A] dark:text-slate-200">{ROLE_DEFAULTS[role].label}</strong>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {loginError && <p role="alert" className="text-xs font-semibold text-[#DC2626]">{loginError}</p>}
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(true);
                    setForgotSent(false);
                  }}
                  className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 min-h-[32px]"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full disabled:opacity-50 min-h-[48px] mt-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition"
            >
              <span>{submitting ? 'Signing in…' : `Enter as ${role}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-[#64748B] dark:text-slate-500">
        Barangay Booy Health Center • Tagbilaran City, Bohol • Prototype UI (Mock Local Data Only)
      </footer>

      {/* Forgot Password Glassmorphic Modal */}
      {showForgot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="forgot-title" className="text-base font-bold text-[#0F172A] dark:text-white">
                  Reset Staff Password
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                  Enter your registered email or mobile number, or visit the Barangay Booy BHW desk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/60 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {forgotSent ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/30 p-3.5 text-xs text-[#16A34A] dark:text-green-400 font-medium">
                  Demo reset instructions sent to <strong>{forgotContact}</strong>. For staff
                  without email access, BHW Elena Oclarit can reset credentials at the Barangay Booy
                  Health Center desk.
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="w-full min-h-[44px] rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="mt-4 space-y-4">
                <input
                  type="text"
                  required
                  value={forgotContact}
                  onChange={(e) => setForgotContact(e.target.value)}
                  placeholder="Email or 09XX-XXX-XXXX"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgot(false)}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
                  >
                    Send Reset Link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

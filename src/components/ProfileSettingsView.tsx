import { useEffect, useState, type FormEvent } from 'react';
import { sendPasswordResetEmail, updateProfile, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogOut,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import type { PlanTier, SmeBusiness } from '../types/sprout';

interface ProfileSettingsViewProps {
  user: User | null;
  isDemoMode: boolean;
  businesses: SmeBusiness[];
  activeBusiness: SmeBusiness | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onChangePlanTier: (tier: PlanTier) => Promise<void>;
  onDeleteActiveBusiness: () => void;
  onProfileUpdated: (displayName: string) => void;
  onBackToWorkspace: () => void;
  onLogout: () => Promise<void>;
}

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name || email || 'SP').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ProfileSettingsView({
  user,
  isDemoMode,
  businesses,
  activeBusiness,
  darkMode,
  onToggleDarkMode,
  onChangePlanTier,
  onDeleteActiveBusiness,
  onProfileUpdated,
  onBackToWorkspace,
  onLogout,
}: ProfileSettingsViewProps) {
  const [displayNameInput, setDisplayNameInput] = useState(user?.displayName ?? 'Amina Yusuf');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [sendingReset, setSendingReset] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [updatingPlan, setUpdatingPlan] = useState(false);

  useEffect(() => {
    setDisplayNameInput(user?.displayName ?? (isDemoMode ? 'Amina Yusuf (Demo)' : ''));
  }, [user?.uid, user?.displayName, isDemoMode]);

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );
  const initials = getInitials(user?.displayName ?? 'Amina Yusuf', user?.email);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const trimmed = displayNameInput.trim();
    if (trimmed.length > 80) {
      setProfileError('Display name must be 80 characters or fewer.');
      return;
    }

    setProfileError(null);
    setProfileSuccess(null);
    setSavingProfile(true);
    try {
      await updateProfile(user, { displayName: trimmed || null });
      onProfileUpdated(trimmed);
      setProfileSuccess(trimmed ? 'Display name updated.' : 'Display name cleared.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setResetError(null);
    setResetSuccess(null);
    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setResetSuccess(`Password reset instructions sent to ${user.email}.`);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setSendingReset(false);
    }
  };

  const handlePlanSwitch = async (tier: PlanTier) => {
    if (!activeBusiness || activeBusiness.planTier === tier) return;
    setUpdatingPlan(true);
    try {
      await onChangePlanTier(tier);
    } finally {
      setUpdatingPlan(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
      <div className="space-y-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to overview
        </button>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Profile &amp; Settings
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Account, plan tier, and workspace theme.
          </p>
        </div>
      </div>

      {/* Account Overview */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-5 sm:p-6 flex items-center gap-4">
          <div className="h-14 w-14 rounded-full bg-blue-600 text-white font-display font-semibold text-lg flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {user?.displayName || user?.email || "Amina's Adire & Fabrics (Demo)"}
            </p>
            {user?.email && (
              <p className="text-sm text-slate-600 dark:text-slate-300 truncate">{user.email}</p>
            )}
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {businesses.length} {businesses.length === 1 ? 'SME business' : 'SME businesses'} ·{' '}
              {isDemoMode ? 'Local sandbox preview' : 'Cloud Firestore synced'}
            </p>
          </div>
        </div>

        {!isDemoMode && user && (
          <form onSubmit={handleSaveProfile} className="p-5 sm:p-6 space-y-3" noValidate>
            <label
              htmlFor="profile-display-name"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Founder display name
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="profile-display-name"
                type="text"
                maxLength={80}
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                className="flex-1 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save name'}
              </button>
            </div>
            {profileError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                {profileError}
              </p>
            )}
            {profileSuccess && (
              <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {profileSuccess}
              </p>
            )}
          </form>
        )}

        {hasPasswordProvider && user?.email && (
          <div className="p-5 sm:p-6 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Password</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Send a reset link to {user.email}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSendResetEmail()}
                disabled={sendingReset}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 px-4 py-2"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                {sendingReset ? 'Sending...' : 'Reset password'}
              </button>
            </div>
            {resetError && <p className="text-xs text-red-600">{resetError}</p>}
            {resetSuccess && <p className="text-xs text-emerald-700">{resetSuccess}</p>}
          </div>
        )}
      </section>

      {/* Plan & Appearance */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
        {activeBusiness && (
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Sprout Plan ({activeBusiness.name})
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Free includes roadmap &amp; ledger. Pro (₦7,000/mo) unlocks AI &amp; Readiness Packs.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start sm:self-auto">
              {(
                [
                  { id: 'free', label: 'Free' },
                  { id: 'pro', label: 'Pro · ₦7,000/mo' },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  disabled={updatingPlan}
                  onClick={() => void handlePlanSwitch(tier.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    activeBusiness.planTier === tier.id
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {darkMode ? (
                <Moon className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Dark mode
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch light or dark theme.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            aria-label="Toggle dark mode"
            onClick={onToggleDarkMode}
            className="relative inline-flex h-7 w-12 min-h-[44px] min-w-[48px] items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span
              aria-hidden="true"
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                darkMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  darkMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        {activeBusiness && (
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                NDPA Data Deletion
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permanently delete {activeBusiness.name} and all records.
              </p>
            </div>
            <button
              type="button"
              onClick={onDeleteActiveBusiness}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 px-4 py-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete business data
            </button>
          </div>
        )}

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Session</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isDemoMode
                ? 'Exit demo mode.'
                : 'Sign out on this device.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 px-4 py-2 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {isDemoMode ? 'Exit demo' : 'Log out'}
          </button>
        </div>
      </section>
    </div>
  );
}

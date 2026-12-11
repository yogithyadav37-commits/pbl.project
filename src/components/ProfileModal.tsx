import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { LogOut, Shield, UserCheck, X } from 'lucide-react';
import { FIELD_LIMITS, UserProfile } from '../types/reclaim';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ProfileModalProps {
  open: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authLoading: boolean;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (input: {
    displayName: string;
    studentId: string;
    department: string;
  }) => Promise<void>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  firebaseUser,
  profile,
  isAdmin,
  authLoading,
  onClose,
  onSignInGoogle,
  onSignOut,
  onSaveProfile,
}) => {
  const [displayName, setDisplayName] = useState(
    profile?.displayName || firebaseUser?.displayName || ''
  );
  const [studentId, setStudentId] = useState(profile?.studentId || '');
  const [department, setDepartment] = useState(profile?.department || 'Computer Science');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    setDisplayName(profile?.displayName || firebaseUser?.displayName || '');
    setStudentId(profile?.studentId || '');
    setDepartment(profile?.department || 'Computer Science');
    setError(null);
    setMessage(null);
  }, [profile, firebaseUser, open]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (displayName.trim().length < 2) {
      setError('Please enter your full student or faculty name.');
      return;
    }
    if (!FIELD_LIMITS.studentId.pattern.test(studentId.trim()) || studentId.trim().length < 2) {
      setError('Student ID must use 2–32 letters, numbers, hyphens, or underscores.');
      return;
    }
    if (department.trim().length < 2) {
      setError('Please enter your campus department.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        studentId: studentId.trim(),
        department: department.trim(),
      });
      setMessage('Campus profile saved to Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2B3F7D] bg-[#101936] p-6 shadow-2xl shadow-black/60">
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2E61] pb-4">
          <div>
            <h2 id="profile-modal-title" className="text-lg font-bold text-white">
              {firebaseUser ? 'Campus Account & Profile' : 'Sign in to ReClaim'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {firebaseUser
                ? firebaseUser.email
                : 'Authenticate with Google via Firebase Auth to sync reports and claims.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-[#1A2752] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {!firebaseUser ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm leading-relaxed text-slate-300">
              Sign in with your verified Google college account to report lost or found items,
              submit private ownership claims, and receive match alerts.
            </p>
            <div className="flex justify-center pt-1">
              <GoogleSignInButton
                onClick={async () => {
                  setError(null);
                  try {
                    await onSignInGoogle();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
                  }
                }}
                disabled={authLoading}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg border border-red-500/40 bg-[#2D141C] px-3 py-2 text-xs text-red-200">
                {error}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-[#22336B] bg-[#0B122B] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                {isAdmin ? (
                  <Shield className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                )}
                Role: {isAdmin ? 'Campus Administrator' : profile?.role || 'Student'}
              </span>
              <span className="font-mono text-[11px] text-slate-400">Verified session</span>
            </div>

            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-200">
                Student / Faculty Name *
              </label>
              <input
                id="profile-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.displayName.max}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-student-id"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Student / Staff ID *
                </label>
                <input
                  id="profile-student-id"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.studentId.max}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g., CS2026-042"
                  className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-department"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Department *
                </label>
                <input
                  id="profile-department"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.department.max}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Science"
                  className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-red-500/40 bg-[#2D141C] px-3 py-2 text-xs text-red-200">
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-lg border border-emerald-500/40 bg-[#0D2A26] px-3 py-2 text-xs font-medium text-emerald-200">
                {message}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-[#1E2E61] pt-4">
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-[#FF5733] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Campus Profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

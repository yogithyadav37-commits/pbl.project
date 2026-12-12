import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { CampusItem, FIELD_LIMITS, MatchResult } from '../types/reclaim';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ClaimModalProps {
  open: boolean;
  isSignedIn: boolean;
  authLoading: boolean;
  targetItem: CampusItem | null;
  targetMatch: MatchResult | null;
  onSignInGoogle: () => Promise<void>;
  onClose: () => void;
  onSubmitClaim: (data: {
    itemId: string;
    matchedItemId?: string;
    itemName: string;
    verificationAnswer: string;
    uniqueMarks: string;
    matchScore?: number;
  }) => Promise<void>;
}

export const ClaimModal: React.FC<ClaimModalProps> = ({
  open,
  isSignedIn,
  authLoading,
  targetItem,
  targetMatch,
  onSignInGoogle,
  onClose,
  onSubmitClaim,
}) => {
  const [verificationAnswer, setVerificationAnswer] = useState('');
  const [uniqueMarks, setUniqueMarks] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open || (!targetItem && !targetMatch)) return null;

  const item = targetMatch ? targetMatch.foundItem : targetItem!;
  const matchedLost = targetMatch?.lostItem;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSignedIn) {
      setError(
        'Please sign in with your verified campus account before submitting an ownership claim.'
      );
      return;
    }

    const trimmedAnswer = verificationAnswer.trim();
    if (trimmedAnswer.length < FIELD_LIMITS.verificationAnswer.min) {
      setError('Please provide specific private verification details (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitClaim({
        itemId: item.id,
        matchedItemId: matchedLost?.id,
        itemName: item.itemName,
        verificationAnswer: trimmedAnswer,
        uniqueMarks: uniqueMarks.trim(),
        matchScore: targetMatch?.finalScore,
      });
      setVerificationAnswer('');
      setUniqueMarks('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ownership claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#13221A]/45 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="my-8 w-full max-w-xl rounded-2xl border border-[#D5E0D7] bg-white p-6 shadow-2xl shadow-[#13221A]/15">
        <div className="flex items-start justify-between gap-4 border-b border-[#E3EAE4] pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#15803D] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="claim-modal-title" className="text-lg font-bold text-[#13221A]">
                Submit Ownership Claim
              </h2>
              <p className="text-xs text-[#4A5D52]">
                Matches never auto-confirm ownership. Verified campus admins review your private
                answers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close claim dialog"
            className="rounded-md p-1.5 text-[#4A5D52] hover:bg-[#EAF0EB] hover:text-[#13221A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-3.5 text-sm">
          <p className="font-semibold text-[#13221A]">{item.itemName}</p>
          <p className="mt-0.5 text-xs text-[#4A5D52]">
            {item.category} · {item.location} · {item.dateOccurred}
            {targetMatch ? ` · Text match score ${targetMatch.finalScore}%` : ''}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#4A5D52]">{item.description}</p>
        </div>

        {!isSignedIn ? (
          <div className="mt-5 rounded-xl border border-[#D5E0D7] bg-[#F2F5F2] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 text-[#15803D] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#13221A]">Campus Sign-In Required</p>
                <p className="mt-1 text-xs leading-relaxed text-[#4A5D52]">
                  Sign in with your verified Google account so your private verification answer is
                  linked securely to your identity for Campus Administrator review and Student ID
                  handover.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <GoogleSignInButton
                onClick={onSignInGoogle}
                disabled={authLoading}
                label={authLoading ? 'Signing in…' : 'Sign in to Submit Claim'}
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#CBD7CE] bg-white px-4 py-2 text-xs font-semibold text-[#13221A] hover:bg-[#EAF0EB]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="claim-verification-answer"
                className="block text-xs font-semibold text-[#13221A]"
              >
                Private Verification Details * (Describe contents, markings, or hidden features)
              </label>
              <textarea
                id="claim-verification-answer"
                required
                rows={3}
                maxLength={FIELD_LIMITS.verificationAnswer.max}
                value={verificationAnswer}
                onChange={(e) => setVerificationAnswer(e.target.value)}
                placeholder="e.g., Inside pocket contains a blue transit pass, a coffee receipt from Nov 22, or specific initials/serial digits."
                className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
            </div>

            <div>
              <label
                htmlFor="claim-unique-marks"
                className="block text-xs font-semibold text-[#13221A]"
              >
                Additional Proof / When &amp; Where Last Seen (Optional)
              </label>
              <input
                id="claim-unique-marks"
                type="text"
                maxLength={FIELD_LIMITS.uniqueMarks.max}
                value={uniqueMarks}
                onChange={(e) => setUniqueMarks(e.target.value)}
                placeholder="e.g., Scuff on bottom corner, purchase receipt available at pickup"
                className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-sm text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-[#4A5D52]">
              <Lock className="h-3.5 w-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
              <span>
                Your verification response is visible only to you and verified campus
                administrators.
              </span>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[#BE123C]/30 bg-[#FFE4E6] px-3 py-2 text-xs font-medium text-[#881337]"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-[#E3EAE4] pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2 text-sm font-medium text-[#13221A] hover:bg-[#EAF0EB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit Verification Claim'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

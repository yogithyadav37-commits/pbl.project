import React from 'react';
import { Bell, CheckCircle2, Clock, Lock, MailCheck, Search, ShieldCheck } from 'lucide-react';
import { OwnershipClaim, UserNotification } from '../types/reclaim';
import { ScrollReveal } from './ScrollReveal';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ClaimsNotificationsViewProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  authLoading: boolean;
  claims: OwnershipClaim[];
  notifications: UserNotification[];
  onSignInGoogle: () => Promise<void>;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onBrowseMatches: () => void;
  onOpenAdminConsole: () => void;
}

export const ClaimsNotificationsView: React.FC<ClaimsNotificationsViewProps> = ({
  isSignedIn,
  isAdmin,
  userEmail,
  authLoading,
  claims,
  notifications,
  onSignInGoogle,
  onMarkNotificationRead,
  onMarkAllRead,
  onBrowseMatches,
  onOpenAdminConsole,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const statusMeta: Record<OwnershipClaim['status'], { label: string; badge: string }> = {
    pending: { label: 'Pending Admin Review', badge: 'bg-[#FEF3C7] text-[#B45309]' },
    approved: { label: 'Approved for Pickup', badge: 'bg-[#E0F2FE] text-[#0C4A6E]' },
    rejected: { label: 'Verification Declined', badge: 'bg-[#FFE4E6] text-[#881337]' },
    handed_over: { label: 'Returned & Handed Over', badge: 'bg-[#DCFCE7] text-[#14532D]' },
  };

  if (!isSignedIn) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
        <section
          aria-labelledby="claims-gate-heading"
          className="rounded-2xl border border-[#D5E0D7] bg-white p-8 shadow-sm"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#CBD7CE] bg-[#E3EAE4] text-[#15803D]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>

          <h1
            id="claims-gate-heading"
            className="mt-5 text-2xl font-extrabold tracking-tight text-[#13221A]"
          >
            Sign in to View Ownership Claims &amp; Alerts
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5D52]">
            Private ownership verification answers, match alerts, and handover receipts are
            strictly protected and visible only to the verified claimant or authorized campus
            administrators.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <GoogleSignInButton
              onClick={onSignInGoogle}
              disabled={authLoading}
              label={authLoading ? 'Signing in…' : 'Sign in with Campus Account'}
            />
            <button
              type="button"
              onClick={onBrowseMatches}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2.5 text-xs font-semibold text-[#13221A] transition-colors hover:bg-[#EAF0EB]"
            >
              <Search className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
              <span>Browse Public Matches</span>
            </button>
          </div>

          <p className="mt-6 border-t border-[#E3EAE4] pt-4 text-xs leading-relaxed text-[#4A5D52]">
            Campus Administrator? Sign in with your authorized administrator Google account to
            authenticate ownership clues and complete item handovers in the restricted Admin
            Console.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#CBD7CE] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#13221A]">
            Ownership Claims &amp; Notifications
          </h1>
          <p className="mt-1 text-sm text-[#4A5D52]">
            Signed in as {userEmail || 'Verified Campus Member'} · Track your private verification
            reviews, match alerts, and campus desk handovers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminConsole}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#15803D]/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#166534]"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Admin Handover Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBrowseMatches}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0369A1] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0369A1]/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#075985]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Find Potential Matches</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Submitted Claims */}
        <section aria-labelledby="my-claims-heading" className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="my-claims-heading" className="text-base font-bold text-[#13221A]">
              {isAdmin ? 'All Campus Ownership Claims' : 'Your Submitted Ownership Claims'} (
              {claims.length})
            </h2>
          </div>

          {claims.length === 0 ? (
            <div className="rounded-xl border border-[#D5E0D7] bg-white p-8 text-center shadow-sm">
              <Clock className="mx-auto h-7 w-7 text-[#4A5D52]" aria-hidden="true" />
              <h3 className="mt-3 text-sm font-bold text-[#13221A]">No ownership claims yet</h3>
              <p className="mt-1 text-xs text-[#4A5D52]">
                When you find a matching campus item, submit private verification details to initiate
                a verified campus administrator review.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {claims.map((claim, idx) => {
                const st = statusMeta[claim.status];
                return (
                  <ScrollReveal key={claim.id} delay={idx * 0.06}>
                    <article className="rounded-xl border border-[#D5E0D7] bg-white p-5 shadow-sm transition-all duration-200 hover:border-[#15803D]/55 hover:shadow-md">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-[#13221A]">{claim.itemName}</h3>
                        <span className={`rounded px-2 py-0.5 text-xs font-bold ${st.badge}`}>
                          {st.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#4A5D52]">
                        Claimant: {claim.claimantName} · Submitted {claim.createdAt.slice(0, 10)}
                        {typeof claim.matchScore === 'number'
                          ? ` · Suggested match ${claim.matchScore}%`
                          : ''}
                      </p>
                      <div className="mt-3 rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-3 text-xs text-[#13221A]">
                        <p className="font-semibold text-[#0369A1]">Private Verification Submitted</p>
                        <p className="mt-1 leading-relaxed text-[#4A5D52]">
                          {claim.verificationAnswer}
                        </p>
                        {claim.uniqueMarks && (
                          <p className="mt-1 text-[#4A5D52]">
                            Additional marks: {claim.uniqueMarks}
                          </p>
                        )}
                      </div>
                      {claim.adminNotes && (
                        <p className="mt-3 flex items-start gap-1.5 text-xs font-semibold text-[#14532D]">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]"
                            aria-hidden="true"
                          />
                          <span>Admin audit note: {claim.adminNotes}</span>
                        </p>
                      )}
                    </article>
                  </ScrollReveal>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Notifications Feed */}
        <section aria-labelledby="notifications-heading" className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="notifications-heading" className="text-base font-bold text-[#13221A]">
              Notifications ({unreadCount} unread)
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-xs font-semibold text-[#0369A1] hover:text-[#15803D] transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="rounded-xl border border-[#D5E0D7] bg-white divide-y divide-[#E3EAE4] overflow-hidden shadow-sm">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="mx-auto h-7 w-7 text-[#4A5D52]" aria-hidden="true" />
                <p className="mt-2 text-xs text-[#4A5D52]">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 transition-colors ${n.read ? 'bg-white' : 'bg-[#EAF0EB]/70'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#13221A]">{n.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#4A5D52]">{n.message}</p>
                      <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[#4A5D52]">
                        {n.createdAt.slice(0, 10)} · {n.kind}
                      </p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead(n.id)}
                        className="whitespace-nowrap shrink-0 text-xs font-semibold text-[#0369A1] hover:text-[#15803D] transition-colors"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl border border-[#D5E0D7] bg-white p-4 text-xs text-[#4A5D52] shadow-sm space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#13221A]">
              <MailCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              <span>Admin-Verified Handover Process</span>
            </div>
            <p className="leading-relaxed">
              Only verified Campus Administrators can compare private clues, authenticate Student
              IDs, authorize pickup, and complete physical handovers at the Lost &amp; Found desk.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};

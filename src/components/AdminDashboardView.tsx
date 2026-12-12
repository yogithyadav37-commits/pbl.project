import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  IdCard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  AdminRecord,
  CampusItem,
  DEFAULT_MATCHING_CONFIG,
  HandoverVerificationInput,
  ItemCategory,
  MatchResult,
  MatchingConfig,
  OwnershipClaim,
} from '../types/reclaim';
import { JAVA_BLUEPRINT_FILES, JAVA_PROJECT_TREE } from '../data/javaBlueprint';
import { AdminAccessEvaluation, validateAdminGrantInput } from '../utils/adminSecurity';
import { GoogleSignInButton } from './GoogleSignInButton';
import { TiltCard3D } from './TiltCard3D';

interface AdminDashboardViewProps {
  items: CampusItem[];
  matches: MatchResult[];
  claims: OwnershipClaim[];
  categories: ItemCategory[];
  matchingConfig: MatchingConfig;
  adminAccess: AdminAccessEvaluation;
  adminEmail: string | null;
  currentUserUid: string | null;
  authLoading: boolean;
  adminsList: AdminRecord[];
  bootstrappedAdminEmail: string;
  workspaceConnected: boolean;
  workspaceEmail: string | null;
  lastSpreadsheetUrl: string | null;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onReturnHome: () => void;
  onLoadPrivateRecord: (itemId: string) => Promise<string | null>;
  onGrantAdmin: (uid: string, email: string) => Promise<void>;
  onRevokeAdmin: (uid: string) => Promise<void>;
  onConnectWorkspace: () => Promise<void>;
  onDisconnectWorkspace: () => Promise<void>;
  onRequestSheetsExport: () => void;
  onRequestSendEmail: (payload: { to: string; subject: string; body: string }) => void;
  onUpdateClaimStatus: (
    claim: OwnershipClaim,
    status: OwnershipClaim['status'],
    verification: HandoverVerificationInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMatchingConfig: (next: MatchingConfig) => Promise<void>;
  onAddCategory: (name: string, description: string) => Promise<void>;
  onToggleCategory: (id: string) => void;
}

type AdminTab = 'claims' | 'engine' | 'workspace' | 'access' | 'java';

interface ClaimChecklistDraft {
  cluesVerified: boolean;
  studentIdChecked: boolean;
  verifiedStudentId: string;
  adminNotes: string;
}

const EMPTY_CHECKLIST: ClaimChecklistDraft = {
  cluesVerified: false,
  studentIdChecked: false,
  verifiedStudentId: '',
  adminNotes: '',
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  items,
  matches,
  claims,
  categories,
  matchingConfig,
  adminAccess,
  adminEmail,
  currentUserUid,
  authLoading,
  adminsList,
  bootstrappedAdminEmail,
  workspaceConnected,
  workspaceEmail,
  lastSpreadsheetUrl,
  onSignInGoogle,
  onSignOut,
  onReturnHome,
  onLoadPrivateRecord,
  onGrantAdmin,
  onRevokeAdmin,
  onConnectWorkspace,
  onDisconnectWorkspace,
  onRequestSheetsExport,
  onRequestSendEmail,
  onUpdateClaimStatus,
  onUpdateMatchingConfig,
  onAddCategory,
  onToggleCategory,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('claims');
  const [draftConfig, setDraftConfig] = useState<MatchingConfig>(matchingConfig);
  const [configSaved, setConfigSaved] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const [checklistsByClaim, setChecklistsByClaim] = useState<Record<string, ClaimChecklistDraft>>(
    {}
  );
  const [claimErrorById, setClaimErrorById] = useState<Record<string, string | null>>({});
  const [busyClaimId, setBusyClaimId] = useState<string | null>(null);
  const [privateRecordsByItemId, setPrivateRecordsByItemId] = useState<
    Record<string, string | null>
  >({});

  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [adminGrantError, setAdminGrantError] = useState<string | null>(null);
  const [adminGrantBusy, setAdminGrantBusy] = useState(false);

  const [mailTo, setMailTo] = useState('ananya.rao@campus.edu');
  const [mailSubject, setMailSubject] = useState('ReClaim: Your Campus Item Claim Status Update');
  const [mailBody, setMailBody] = useState(
    'Hello,\n\nYour ownership claim for "Black Wallet" has been verified by the Campus Lost & Found office. Please bring your Student ID to the Main Library Security Desk to complete handover.\n\nRegards,\nReClaim Campus Administration'
  );

  const [selectedBlueprintId, setSelectedBlueprintId] = useState(JAVA_BLUEPRINT_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setDraftConfig(matchingConfig);
  }, [matchingConfig]);

  useEffect(() => {
    if (!adminAccess.allowed || claims.length === 0) return;

    let cancelled = false;
    const itemIdsToLoad = Array.from(
      new Set(
        claims
          .map((c) => c.itemId)
          .filter((itemId) => {
            const localItem = items.find((i) => i.id === itemId);
            if (localItem?.privateCharacteristics) return false;
            return !(itemId in privateRecordsByItemId);
          })
      )
    );

    if (itemIdsToLoad.length === 0) return;

    Promise.all(
      itemIdsToLoad.map(async (itemId) => {
        const record = await onLoadPrivateRecord(itemId);
        return [itemId, record] as const;
      })
    ).then((entries) => {
      if (cancelled) return;
      setPrivateRecordsByItemId((prev) => {
        const next = { ...prev };
        for (const [id, value] of entries) {
          next[id] = value;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [adminAccess.allowed, claims, items, onLoadPrivateRecord, privateRecordsByItemId]);

  // HARD SECURITY GATE: Never render Admin Console, claims, private clues, or controls unless verified admin
  if (!adminAccess.allowed) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
        <section
          aria-labelledby="admin-security-gate-title"
          className="rounded-2xl border border-[#D5E0D7] bg-white p-8 shadow-sm"
        >
          {adminAccess.status === 'loading' ? (
            <div className="flex flex-col items-center py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#15803D]" aria-hidden="true" />
              <h1
                id="admin-security-gate-title"
                className="mt-4 text-lg font-bold text-[#13221A]"
              >
                Verifying Campus Administrator Credentials
              </h1>
              <p className="mt-1.5 text-xs text-[#4A5D52]">
                Checking verified account identity against the ReClaim Admin Registry…
              </p>
            </div>
          ) : adminAccess.status === 'unauthenticated' ? (
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#CBD7CE] bg-[#E3EAE4] text-[#15803D]">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </div>

              <h1
                id="admin-security-gate-title"
                className="mt-5 text-2xl font-extrabold tracking-tight text-[#13221A]"
              >
                Restricted: Campus Administrator Console
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5D52]">
                {adminAccess.reason}
              </p>

              <ul className="mt-6 space-y-2.5 rounded-xl border border-[#D5E0D7] bg-[#F2F5F2] p-4 text-xs text-[#4A5D52]">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-[#13221A]">Real Admin Verification:</strong> Requires a
                    verified Google account listed in the Firestore Admin Registry.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#13221A]">Private Clue Isolation:</strong> Claimant
                    answers and hidden found-item features are never exposed to guests or students.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <IdCard
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-[#13221A]">Audited Handover Protocol:</strong>{' '}
                    Completing any handover requires clue confirmation and verified Student / Staff
                    ID entry.
                  </span>
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <GoogleSignInButton
                  onClick={onSignInGoogle}
                  disabled={authLoading}
                  label={authLoading ? 'Signing in…' : 'Sign in as Campus Administrator'}
                />
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2.5 text-xs font-semibold text-[#13221A] transition-colors hover:bg-[#EAF0EB]"
                >
                  Return to Home
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#BE123C]/25 bg-[#FFE4E6] text-[#BE123C]">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>

              <h1
                id="admin-security-gate-title"
                className="mt-5 text-2xl font-extrabold tracking-tight text-[#13221A]"
              >
                Access Denied — Administrator Clearance Required
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5D52]">
                {adminAccess.reason}
              </p>

              <div className="mt-5 rounded-xl border border-[#D5E0D7] bg-[#F2F5F2] p-4 text-xs space-y-1.5">
                <p className="text-[#4A5D52]">
                  Signed-in account:{' '}
                  <span className="font-semibold text-[#13221A]">
                    {adminEmail || 'Unknown account'}
                  </span>
                </p>
                {currentUserUid && (
                  <p className="font-mono text-[11px] text-[#4A5D52] break-all">
                    Account UID: {currentUserUid}
                  </p>
                )}
                <p className="pt-1 text-[#4A5D52] leading-relaxed">
                  Students and faculty can report items and track their own claims on the Claims
                  page. If you are a campus security officer, ask the primary administrator to add
                  your UID to the Admin Registry.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#BE123C] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#9F1239]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out &amp; Switch Account</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2.5 text-xs font-semibold text-[#13221A] transition-colors hover:bg-[#EAF0EB]"
                >
                  Return to Home
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    );
  }

  // ---- AUTHORIZED REAL CAMPUS ADMINISTRATOR CONSOLE ----

  const lostCount = items.filter((i) => i.type === 'lost').length;
  const foundCount = items.filter((i) => i.type === 'found').length;
  const returnedCount = items.filter((i) => i.status === 'returned').length;
  const pendingClaimsCount = claims.filter((c) => c.status === 'pending').length;
  const potentialMatchCount = matches.filter((m) => m.tier !== 'low').length;
  const weightSum =
    draftConfig.descriptionWeight +
    draftConfig.nameWeight +
    draftConfig.categoryWeight +
    draftConfig.locationWeight +
    draftConfig.dateWeight;

  const selectedBlueprint =
    JAVA_BLUEPRINT_FILES.find((f) => f.id === selectedBlueprintId) ?? JAVA_BLUEPRINT_FILES[0];

  const getChecklist = (claim: OwnershipClaim): ClaimChecklistDraft => {
    const existing = checklistsByClaim[claim.id];
    if (existing) return existing;
    return {
      ...EMPTY_CHECKLIST,
      cluesVerified: claim.status === 'approved',
      adminNotes: claim.adminNotes ?? '',
    };
  };

  const updateChecklist = (claim: OwnershipClaim, patch: Partial<ClaimChecklistDraft>) => {
    const current = getChecklist(claim);
    setChecklistsByClaim((prev) => ({
      ...prev,
      [claim.id]: { ...current, ...patch },
    }));
    setClaimErrorById((prev) => ({ ...prev, [claim.id]: null }));
  };

  const handleClaimAction = async (
    claim: OwnershipClaim,
    nextStatus: OwnershipClaim['status']
  ) => {
    const draft = getChecklist(claim);
    setBusyClaimId(claim.id);
    setClaimErrorById((prev) => ({ ...prev, [claim.id]: null }));
    try {
      const result = await onUpdateClaimStatus(claim, nextStatus, {
        cluesVerified: draft.cluesVerified,
        studentIdChecked: draft.studentIdChecked,
        verifiedStudentId: draft.verifiedStudentId,
        adminNotes: draft.adminNotes,
      });
      if (!result.ok && result.error) {
        setClaimErrorById((prev) => ({ ...prev, [claim.id]: result.error || null }));
      }
    } finally {
      setBusyClaimId(null);
    }
  };

  const handleSaveConfig = async () => {
    await onUpdateMatchingConfig(draftConfig);
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim().length < 2) return;
    await onAddCategory(newCatName.trim(), newCatDesc.trim());
    setNewCatName('');
    setNewCatDesc('');
  };

  const handleGrantAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminGrantError(null);
    const check = validateAdminGrantInput(newAdminUid, newAdminEmail);
    if (!check.valid || !check.cleanUid || !check.cleanEmail) {
      setAdminGrantError(check.error || 'Invalid administrator input.');
      return;
    }
    setAdminGrantBusy(true);
    try {
      await onGrantAdmin(check.cleanUid, check.cleanEmail);
      setNewAdminUid('');
      setNewAdminEmail('');
    } catch (err) {
      setAdminGrantError(err instanceof Error ? err.message : 'Unable to authorize admin.');
    } finally {
      setAdminGrantBusy(false);
    }
  };

  const handleCopyCode = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const handleDownloadBlueprint = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.split('/').pop() || 'reclaim-file.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#CBD7CE] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#13221A]">
            Campus Administrator Console
          </h1>
          <p className="mt-1 text-sm text-[#4A5D52]">
            Authenticate ownership claims, verify physical Student IDs to complete handovers, tune
            matching weights, and manage administrator access.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#14532D]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
          <span>Verified Campus Admin · {adminEmail}</span>
        </div>
      </div>

      {/* 6-Metric Campus KPI Strip */}
      <section
        aria-label="Administrator overview statistics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {[
          { label: 'Campus Users', value: 148, tone: 'text-[#13221A]', bar: 'bg-[#4A5D52]', glare: 'emerald' as const },
          { label: 'Lost Reports', value: lostCount, tone: 'text-[#D97706]', bar: 'bg-[#D97706]', glare: 'coral' as const },
          { label: 'Found Reports', value: foundCount, tone: 'text-[#15803D]', bar: 'bg-[#15803D]', glare: 'emerald' as const },
          { label: 'Potential Matches', value: potentialMatchCount, tone: 'text-[#0369A1]', bar: 'bg-[#0369A1]', glare: 'cobalt' as const },
          { label: 'Pending Claims', value: pendingClaimsCount, tone: 'text-[#B45309]', bar: 'bg-[#B45309]', glare: 'coral' as const },
          { label: 'Returned Items', value: returnedCount, tone: 'text-[#14532D]', bar: 'bg-[#15803D]', glare: 'emerald' as const },
        ].map((kpi) => (
          <TiltCard3D
            key={kpi.label}
            maxTilt={5.5}
            glareTone={kpi.glare}
            className="rounded-xl border border-[#D5E0D7] bg-white shadow-sm hover:border-[#15803D]/55 hover:shadow-md"
          >
            <div className={`h-1 w-full ${kpi.bar}`} />
            <div className="px-4 py-3">
              <p className="text-xs font-semibold text-[#4A5D52]">{kpi.label}</p>
              <p className={`mt-1 font-mono text-2xl font-extrabold tabular-nums ${kpi.tone}`}>
                {kpi.value}
              </p>
            </div>
          </TiltCard3D>
        ))}
      </section>

      {/* Admin Sub-Navigation */}
      <div
        className="flex flex-wrap items-center gap-1 rounded-lg border border-[#D5E0D7] bg-[#E3EAE4] p-1 w-fit"
        role="tablist"
      >
        {[
          { id: 'claims' as const, label: `Claims & Handover (${pendingClaimsCount})` },
          { id: 'engine' as const, label: 'Matching Thresholds' },
          { id: 'workspace' as const, label: 'Sheets, Gmail & Categories' },
          { id: 'access' as const, label: `Admin Access (${adminsList.length + 1})` },
          { id: 'java' as const, label: 'Java Blueprint' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={adminTab === tab.id}
            onClick={() => setAdminTab(tab.id)}
            className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              adminTab === tab.id
                ? 'bg-white text-[#13221A] shadow-sm'
                : 'text-[#4A5D52] hover:text-[#13221A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CLAIMS VERIFICATION & OWNERSHIP HANDOVER */}
      {adminTab === 'claims' && (
        <section aria-label="Ownership claim verification and handover queue" className="space-y-4">
          {claims.length === 0 ? (
            <div className="rounded-xl border border-[#D5E0D7] bg-white p-8 text-center text-sm text-[#4A5D52] shadow-sm">
              No ownership claims have been submitted yet.
            </div>
          ) : (
            claims.map((claim) => {
              const targetItem = items.find((i) => i.id === claim.itemId);
              const privateClue =
                targetItem?.privateCharacteristics ||
                privateRecordsByItemId[claim.itemId] ||
                null;
              const checklist = getChecklist(claim);
              const claimErr = claimErrorById[claim.id];
              const isBusy = busyClaimId === claim.id;

              const statusBadge =
                claim.status === 'handed_over'
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : claim.status === 'rejected'
                  ? 'bg-[#FFE4E6] text-[#881337]'
                  : claim.status === 'approved'
                  ? 'bg-[#E0F2FE] text-[#0C4A6E]'
                  : 'bg-[#FEF3C7] text-[#B45309]';

              return (
                <article
                  key={claim.id}
                  className="rounded-xl border border-[#D5E0D7] bg-white p-5 space-y-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E3EAE4] pb-3">
                    <div>
                      <h2 className="text-base font-bold text-[#13221A]">
                        {claim.itemName} — Claim by {claim.claimantName}
                      </h2>
                      <p className="text-xs text-[#4A5D52]">
                        {claim.claimantEmail} · Submitted {claim.createdAt.slice(0, 10)}
                        {typeof claim.matchScore === 'number'
                          ? ` · Engine score ${claim.matchScore}%`
                          : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-xs font-semibold uppercase ${statusBadge}`}
                    >
                      Status: {claim.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Side-by-side Private Verification Check */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-3.5 text-xs">
                      <p className="font-semibold text-[#13221A]">
                        Claimant&apos;s Private Verification Answer
                      </p>
                      <p className="mt-1.5 leading-relaxed text-[#4A5D52]">
                        {claim.verificationAnswer}
                      </p>
                      {claim.uniqueMarks && (
                        <p className="mt-1.5 text-[#4A5D52]">Unique marks: {claim.uniqueMarks}</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#0369A1]/25 bg-[#E0F2FE]/60 p-3.5 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-[#0C4A6E]">
                        <Lock className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                        <span>Admin-Only Private Record on Found Item</span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[#13221A]">
                        {privateClue ||
                          'No private text record stored in Firestore — inspect the physical tag locked at the Campus Lost & Found Desk.'}
                      </p>
                    </div>
                  </div>

                  {/* Terminal Locked States vs Active Ownership Authentication Workflow */}
                  {claim.status === 'handed_over' ? (
                    <div className="rounded-lg border border-[#15803D]/30 bg-[#DCFCE7] p-4 text-xs text-[#14532D]">
                      <div className="flex items-center gap-2 font-bold text-[#14532D]">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                        <span>Handover Completed &amp; Permanently Audited</span>
                      </div>
                      {claim.adminNotes && (
                        <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-[#13221A]">
                          {claim.adminNotes}
                        </p>
                      )}
                    </div>
                  ) : claim.status === 'rejected' ? (
                    <div className="rounded-lg border border-[#BE123C]/25 bg-[#FFE4E6] p-4 text-xs text-[#881337]">
                      <div className="flex items-center gap-2 font-bold text-[#881337]">
                        <ShieldAlert className="h-4 w-4 shrink-0 text-[#BE123C]" aria-hidden="true" />
                        <span>Verification Declined</span>
                      </div>
                      {claim.adminNotes && (
                        <p className="mt-1.5 leading-relaxed text-[#13221A]">{claim.adminNotes}</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#D5E0D7] bg-[#F2F5F2] p-4 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#13221A]">
                        <UserCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                        <span>Ownership Authentication &amp; Physical Handover Protocol</span>
                      </div>

                      <div className="space-y-2.5 text-xs text-[#4A5D52]">
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checklist.cluesVerified}
                            onChange={(e) =>
                              updateChecklist(claim, { cluesVerified: e.target.checked })
                            }
                            className="mt-0.5 h-4 w-4 rounded border-[#CBD7CE] bg-white accent-[#15803D]"
                          />
                          <span>
                            <strong className="text-[#13221A]">Step 1 — Authenticate Clues:</strong>{' '}
                            I compared the claimant&apos;s private verification answer with the
                            admin-only found item record and confirmed a legitimate match.
                          </span>
                        </label>

                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checklist.studentIdChecked}
                            onChange={(e) =>
                              updateChecklist(claim, { studentIdChecked: e.target.checked })
                            }
                            className="mt-0.5 h-4 w-4 rounded border-[#CBD7CE] bg-white accent-[#15803D]"
                          />
                          <span>
                            <strong className="text-[#13221A]">Step 2 — Desk ID Check:</strong> I
                            physically inspected the claimant&apos;s Student or Staff ID card at the
                            Campus Lost &amp; Found Desk prior to releasing the item.
                          </span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`student-id-${claim.id}`}
                            className="block text-xs font-semibold text-[#13221A]"
                          >
                            Verified Student / Staff ID (for Handover)
                          </label>
                          <input
                            id={`student-id-${claim.id}`}
                            type="text"
                            maxLength={32}
                            value={checklist.verifiedStudentId}
                            onChange={(e) =>
                              updateChecklist(claim, { verifiedStudentId: e.target.value })
                            }
                            placeholder="e.g., CS2026-042"
                            className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-1.5 font-mono text-xs text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                          />
                        </div>

                        <div className="sm:col-span-8">
                          <label
                            htmlFor={`admin-note-${claim.id}`}
                            className="block text-xs font-semibold text-[#13221A]"
                          >
                            Audit / Handover Note (Required if declining)
                          </label>
                          <input
                            id={`admin-note-${claim.id}`}
                            type="text"
                            maxLength={350}
                            value={checklist.adminNotes}
                            onChange={(e) =>
                              updateChecklist(claim, { adminNotes: e.target.value })
                            }
                            placeholder="e.g., Matched transit card inside wallet; released at Main Library Desk"
                            className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-1.5 text-xs text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                          />
                        </div>
                      </div>

                      {claimErr && (
                        <p
                          role="alert"
                          className="rounded-lg border border-[#BE123C]/30 bg-[#FFE4E6] px-3 py-2 text-xs font-medium text-[#881337]"
                        >
                          {claimErr}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy || claim.status === 'approved'}
                            onClick={() => handleClaimAction(claim, 'approved')}
                            className="whitespace-nowrap rounded-lg bg-[#0369A1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#075985] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {claim.status === 'approved' ? 'Approved for Pickup' : 'Approve for Pickup'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleClaimAction(claim, 'handed_over')}
                            className="whitespace-nowrap rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Authenticate &amp; Complete Handover
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleClaimAction(claim, 'rejected')}
                            className="whitespace-nowrap rounded-lg border border-[#BE123C]/35 bg-[#FFE4E6] px-3.5 py-2 text-xs font-semibold text-[#881337] hover:bg-[#FECDD3] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Decline Claim
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setMailTo(claim.claimantEmail);
                            setMailSubject(`ReClaim Update: ${claim.itemName}`);
                            setMailBody(
                              `Hello ${claim.claimantName},\n\nYour ownership claim for "${claim.itemName}" has been reviewed by Campus Lost & Found.\n\nNotes: ${
                                checklist.adminNotes ||
                                'Please bring your Student ID to the Campus Security Desk to complete handover.'
                              }\n\nRegards,\nReClaim Administration`
                            );
                            setAdminTab('workspace');
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs font-medium text-[#13221A] hover:bg-[#EAF0EB]"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                          <span>Email Claimant</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: MATCHING ENGINE WEIGHTS & THRESHOLDS */}
      {adminTab === 'engine' && (
        <section
          aria-label="Intelligent text matching engine configuration"
          className="rounded-xl border border-[#D5E0D7] bg-white p-6 space-y-6 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3EAE4] pb-4">
            <div className="flex items-center gap-2.5">
              <Sliders className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[#13221A]">
                  Text Matching Weights &amp; Classification Thresholds
                </h2>
                <p className="text-xs text-[#4A5D52]">
                  Adjust factor weights and tier cutoffs. Changes immediately recalculate all live
                  campus matches.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDraftConfig(DEFAULT_MATCHING_CONFIG)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-3 py-1.5 text-xs font-medium text-[#13221A] hover:bg-[#EAF0EB]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-[#13221A]">Weighted Factors</h3>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    weightSum === 100 ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  Total: {weightSum}% (auto-normalized)
                </span>
              </div>

              {(
                [
                  ['descriptionWeight', 'Description Similarity (TF-IDF + Jaccard + Synonyms)'],
                  ['nameWeight', 'Item Name Similarity'],
                  ['categoryWeight', 'Category Similarity'],
                  ['locationWeight', 'Campus Location Proximity'],
                  ['dateWeight', 'Date Proximity'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`slider-${key}`} className="font-medium text-[#13221A]">
                      {label}
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-[#0369A1]">
                      {draftConfig[key]}%
                    </span>
                  </div>
                  <input
                    id={`slider-${key}`}
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={draftConfig[key]}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full accent-[#15803D]"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-5 lg:border-l lg:border-[#E3EAE4] lg:pl-6">
              <h3 className="text-sm font-bold text-[#13221A]">Match Tier Thresholds</h3>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-high" className="font-medium text-[#13221A]">
                    High Potential Match Minimum Score
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#15803D]">
                    ≥ {draftConfig.highThreshold}%
                  </span>
                </div>
                <input
                  id="slider-high"
                  type="range"
                  min={55}
                  max={90}
                  step={1}
                  value={draftConfig.highThreshold}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDraftConfig((prev) => ({
                      ...prev,
                      highThreshold: val,
                      possibleThreshold: Math.min(prev.possibleThreshold, val - 10),
                    }));
                  }}
                  className="mt-1.5 w-full accent-[#15803D]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-possible" className="font-medium text-[#13221A]">
                    Possible Match Minimum Score
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#B45309]">
                    ≥ {draftConfig.possibleThreshold}%
                  </span>
                </div>
                <input
                  id="slider-possible"
                  type="range"
                  min={25}
                  max={Math.max(25, draftConfig.highThreshold - 10)}
                  step={1}
                  value={draftConfig.possibleThreshold}
                  onChange={(e) =>
                    setDraftConfig((prev) => ({
                      ...prev,
                      possibleThreshold: Number(e.target.value),
                    }))
                  }
                  className="mt-1.5 w-full accent-[#D97706]"
                />
              </div>

              <div className="rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-3.5 text-xs text-[#4A5D52] leading-relaxed">
                <strong className="text-[#13221A]">Secondary Image Safeguard:</strong> Optional
                visual histogram similarity is capped at +5 supplementary points and only applies
                when the primary text score is already ≥ 40%. Photographs can never override text
                matching.
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="rounded-lg bg-[#15803D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  Apply &amp; Save Thresholds
                </button>
                {configSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Updated live matches
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: GOOGLE SHEETS, GMAIL & CATEGORY MANAGEMENT */}
      {adminTab === 'workspace' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-[#D5E0D7] bg-white p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3EAE4] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#13221A]">
                    Google Sheets &amp; Gmail Workspace Actions
                  </h2>
                  <p className="mt-0.5 text-xs text-[#4A5D52]">
                    {workspaceConnected
                      ? `Connected as ${workspaceEmail || 'Google Workspace user'} (in-memory token only).`
                      : 'Sign in with Google to export campus audit spreadsheets and dispatch real Gmail updates.'}
                  </p>
                </div>
                {workspaceConnected ? (
                  <button
                    type="button"
                    onClick={onDisconnectWorkspace}
                    className="rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-3.5 py-2 text-xs font-medium text-[#13221A] hover:bg-[#EAF0EB]"
                  >
                    Disconnect Workspace
                  </button>
                ) : (
                  <GoogleSignInButton
                    onClick={onConnectWorkspace}
                    label="Connect Sheets & Gmail"
                  />
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#13221A]">
                    <FileSpreadsheet className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                    <span>Export Campus Log to Google Sheets</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4A5D52]">
                    Creates a 3-tab Google Spreadsheet with {items.length} reports,{' '}
                    {matches.length} scored matches, and {claims.length} ownership claims.
                  </p>
                  {lastSpreadsheetUrl && (
                    <a
                      href={lastSpreadsheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] hover:underline"
                    >
                      <span>Open latest exported Google Sheet</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onRequestSheetsExport}
                  className="whitespace-nowrap shrink-0 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  Export to Sheets
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!mailTo.trim() || !mailSubject.trim() || !mailBody.trim()) return;
                  onRequestSendEmail({
                    to: mailTo.trim(),
                    subject: mailSubject.trim(),
                    body: mailBody.trim(),
                  });
                }}
                className="space-y-3 border-t border-[#E3EAE4] pt-4"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#13221A]">
                  <Mail className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
                  <span>Send Claim or Match Notification via Gmail</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gmail-to" className="block text-xs font-semibold text-[#13221A]">
                      Recipient Email
                    </label>
                    <input
                      id="gmail-to"
                      type="email"
                      required
                      value={mailTo}
                      onChange={(e) => setMailTo(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gmail-subject"
                      className="block text-xs font-semibold text-[#13221A]"
                    >
                      Subject
                    </label>
                    <input
                      id="gmail-subject"
                      type="text"
                      required
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="gmail-body" className="block text-xs font-semibold text-[#13221A]">
                    Message Body
                  </label>
                  <textarea
                    id="gmail-body"
                    rows={4}
                    required
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs text-[#13221A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#4A5D52]">
                    Always asks for explicit confirmation before dispatching via Gmail.
                  </span>
                  <button
                    type="submit"
                    className="whitespace-nowrap shrink-0 rounded-lg bg-[#0369A1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075985]"
                  >
                    Review &amp; Send Email
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#D5E0D7] bg-white p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-[#13221A]">Campus Item Categories</h2>
            <form
              onSubmit={handleCreateCategory}
              className="space-y-2.5 border-b border-[#E3EAE4] pb-4"
            >
              <div>
                <label htmlFor="cat-name" className="block text-xs font-semibold text-[#13221A]">
                  New Category Name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g., Musical Instruments"
                  className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
              <div>
                <label htmlFor="cat-desc" className="block text-xs font-semibold text-[#13221A]">
                  Short Description
                </label>
                <input
                  id="cat-desc"
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="e.g., Guitars, cases, reeds, and tuners"
                  className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Category</span>
              </button>
            </form>

            <ul className="divide-y divide-[#E3EAE4]">
              {categories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#13221A]">{cat.name}</p>
                    {cat.description && (
                      <p className="text-[11px] text-[#4A5D52] truncate">{cat.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCategory(cat.id)}
                    className={`whitespace-nowrap shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${
                      cat.active
                        ? 'bg-[#DCFCE7] text-[#14532D]'
                        : 'bg-[#E3EAE4] text-[#4A5D52]'
                    }`}
                  >
                    {cat.active ? 'Active' : 'Hidden'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* TAB 4: ADMIN ACCESS CONTROL REGISTRY */}
      {adminTab === 'access' && (
        <section
          aria-label="Campus administrator access registry"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 rounded-xl border border-[#D5E0D7] bg-white p-6 space-y-5 shadow-sm">
            <div className="border-b border-[#E3EAE4] pb-4">
              <h2 className="text-base font-bold text-[#13221A]">
                Authorized Campus Administrators
              </h2>
              <p className="mt-1 text-xs text-[#4A5D52]">
                Only accounts listed below can access private found-item clues, authenticate
                ownership claims, or complete item handovers. Enforced server-side by Firestore
                Security Rules.
              </p>
            </div>

            <div className="rounded-lg border border-[#15803D]/25 bg-[#DCFCE7]/60 p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#13221A]">{bootstrappedAdminEmail}</p>
                <p className="mt-0.5 text-[11px] text-[#14532D]">
                  Primary Bootstrapped Administrator (Protected)
                </p>
              </div>
              <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#14532D]">
                ACTIVE · OWNER
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5D52]">
                Delegated Administrators (/admins/{'{uid}'})
              </h3>
              {adminsList.length === 0 ? (
                <p className="rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] p-4 text-xs text-[#4A5D52]">
                  No additional campus staff administrators have been granted access yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#E3EAE4] rounded-lg border border-[#D5E0D7] bg-[#F2F5F2]">
                  {adminsList.map((rec) => {
                    const isSelf = rec.uid === currentUserUid;
                    return (
                      <li
                        key={rec.uid}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#13221A]">{rec.email}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#4A5D52]">
                            UID: {rec.uid} · Added {rec.grantedAt.slice(0, 10)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => onRevokeAdmin(rec.uid)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#BE123C]/35 bg-[#FFE4E6] px-3 py-1.5 text-xs font-semibold text-[#881337] hover:bg-[#FECDD3] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isSelf ? 'Current Session' : 'Revoke'}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#D5E0D7] bg-white p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-[#13221A]">Authorize Campus Staff Member</h2>
            <p className="text-xs leading-relaxed text-[#4A5D52]">
              Ask the staff member to sign in once and share their Account UID from the Access
              Denied screen, then add their UID and verified campus email below.
            </p>

            <form onSubmit={handleGrantAdminSubmit} className="space-y-3">
              <div>
                <label htmlFor="admin-uid" className="block text-xs font-semibold text-[#13221A]">
                  Firebase User UID *
                </label>
                <input
                  id="admin-uid"
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="e.g., 9Kx7mP2qR..."
                  className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 font-mono text-xs text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-[#13221A]"
                >
                  Verified Campus Email *
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="security.desk@campus.edu"
                  className="mt-1 w-full rounded-lg border border-[#CBD7CE] bg-white px-3 py-2 text-xs text-[#13221A] placeholder:text-[#4A5D52]/65 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                />
              </div>

              {adminGrantError && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#BE123C]/30 bg-[#FFE4E6] px-3 py-2 text-xs font-medium text-[#881337]"
                >
                  {adminGrantError}
                </p>
              )}

              <button
                type="submit"
                disabled={adminGrantBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{adminGrantBusy ? 'Authorizing…' : 'Grant Admin Access'}</span>
              </button>
            </form>

            {currentUserUid && (
              <div className="border-t border-[#E3EAE4] pt-4 text-xs text-[#4A5D52]">
                <p className="font-semibold text-[#13221A]">Your Verified Admin UID</p>
                <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[#D5E0D7] bg-[#F2F5F2] px-3 py-2">
                  <span className="font-mono text-[11px] text-[#13221A] truncate">
                    {currentUserUid}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode('self-uid', currentUserUid)}
                    className="shrink-0 font-semibold text-[#0369A1] hover:text-[#15803D]"
                  >
                    {copiedId === 'self-uid' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 5: JAVA MAVEN / SERVLET / MYSQL BLUEPRINT */}
      {adminTab === 'java' && (
        <section
          aria-label="Java Maven Servlet and MySQL reference blueprint"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-[#D5E0D7] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-[#13221A]">
                <Code2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <span>Maven Project Structure</span>
              </div>
              <p className="mt-1 text-xs text-[#4A5D52]">
                Eclipse IDE + Apache Tomcat 10 + JDBC + MySQL 8 (`reclaim_db`) reference files.
              </p>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#D5E0D7] bg-[#E3EAE4] p-3 font-mono text-[11px] leading-relaxed text-[#13221A]">
                {JAVA_PROJECT_TREE}
              </pre>
            </div>

            <div className="rounded-xl border border-[#D5E0D7] bg-white p-3 space-y-1 shadow-sm">
              {JAVA_BLUEPRINT_FILES.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedBlueprintId(file.id)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                    selectedBlueprint.id === file.id
                      ? 'bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/35'
                      : 'text-[#13221A] hover:bg-[#EAF0EB]'
                  }`}
                >
                  <p className="font-mono text-xs font-semibold truncate">{file.path}</p>
                  <p className="mt-0.5 text-[11px] text-[#4A5D52]">{file.category}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-[#D5E0D7] bg-white p-5 flex flex-col shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3EAE4] pb-3">
              <div>
                <h2 className="font-mono text-sm font-bold text-[#13221A]">
                  {selectedBlueprint.path}
                </h2>
                <p className="mt-0.5 text-xs text-[#4A5D52]">{selectedBlueprint.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCode(selectedBlueprint.id, selectedBlueprint.content)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-3 py-1.5 text-xs font-medium text-[#13221A] hover:bg-[#EAF0EB]"
                >
                  {copiedId === selectedBlueprint.id ? (
                    <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedId === selectedBlueprint.id ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadBlueprint(selectedBlueprint.path, selectedBlueprint.content)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            <pre className="mt-4 max-h-[560px] overflow-auto rounded-lg border border-[#D5E0D7] bg-[#E3EAE4] p-4 font-mono text-xs leading-relaxed text-[#13221A]">
              {selectedBlueprint.content}
            </pre>
          </div>
        </section>
      )}
    </main>
  );
};

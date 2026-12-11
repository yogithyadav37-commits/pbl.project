import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  Mail,
  Plus,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  CampusItem,
  DEFAULT_MATCHING_CONFIG,
  ItemCategory,
  MatchResult,
  MatchingConfig,
  OwnershipClaim,
} from '../types/reclaim';
import { JAVA_BLUEPRINT_FILES, JAVA_PROJECT_TREE } from '../data/javaBlueprint';
import { GoogleSignInButton } from './GoogleSignInButton';
import { TiltCard3D } from './TiltCard3D';

interface AdminDashboardViewProps {
  items: CampusItem[];
  matches: MatchResult[];
  claims: OwnershipClaim[];
  categories: ItemCategory[];
  matchingConfig: MatchingConfig;
  isAdminUser: boolean;
  workspaceConnected: boolean;
  workspaceEmail: string | null;
  lastSpreadsheetUrl: string | null;
  onConnectWorkspace: () => Promise<void>;
  onDisconnectWorkspace: () => Promise<void>;
  onRequestSheetsExport: () => void;
  onRequestSendEmail: (payload: { to: string; subject: string; body: string }) => void;
  onUpdateClaimStatus: (
    claim: OwnershipClaim,
    status: OwnershipClaim['status'],
    notes: string
  ) => Promise<void>;
  onUpdateMatchingConfig: (next: MatchingConfig) => Promise<void>;
  onAddCategory: (name: string, description: string) => Promise<void>;
  onToggleCategory: (id: string) => void;
}

type AdminTab = 'claims' | 'engine' | 'workspace' | 'java';

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  items,
  matches,
  claims,
  categories,
  matchingConfig,
  isAdminUser,
  workspaceConnected,
  workspaceEmail,
  lastSpreadsheetUrl,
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
  const [notesByClaim, setNotesByClaim] = useState<Record<string, string>>({});

  const [mailTo, setMailTo] = useState('ananya.rao@campus.edu');
  const [mailSubject, setMailSubject] = useState('ReClaim: Your Campus Item Claim Status Update');
  const [mailBody, setMailBody] = useState(
    'Hello,\n\nYour ownership claim for "Black Wallet" has been verified by the Campus Lost & Found office. Please bring your Student ID to the Main Library Security Desk to complete handover.\n\nRegards,\nReClaim Campus Administration'
  );

  const [selectedBlueprintId, setSelectedBlueprintId] = useState(JAVA_BLUEPRINT_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  React.useEffect(() => {
    setDraftConfig(matchingConfig);
  }, [matchingConfig]);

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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2E61] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Campus Administrator Console
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Verify ownership claims, tune matching weights, export records to Google Sheets, send
            Gmail alerts, and inspect the Java Maven / MySQL reference architecture.
          </p>
        </div>
        <p className="text-xs text-slate-400">
          {isAdminUser
            ? 'Signed in with Campus Administrator privileges'
            : 'Previewing Admin Console locally (Sign in with admin account to persist Firestore rules writes)'}
        </p>
      </div>

      {/* 6-Metric Campus KPI Strip */}
      <section aria-label="Administrator overview statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Campus Users', value: 148, tone: 'text-white', bar: 'from-[#6366F1] to-[#3B82F6]', glare: 'cobalt' as const },
          { label: 'Lost Reports', value: lostCount, tone: 'text-[#FF6B4A]', bar: 'from-[#FF5733] to-[#FB923C]', glare: 'coral' as const },
          { label: 'Found Reports', value: foundCount, tone: 'text-[#60A5FA]', bar: 'from-[#2563EB] to-[#38BDF8]', glare: 'cobalt' as const },
          { label: 'Potential Matches', value: potentialMatchCount, tone: 'text-[#2DD4BF]', bar: 'from-[#0D9488] to-[#34D399]', glare: 'emerald' as const },
          { label: 'Pending Claims', value: pendingClaimsCount, tone: 'text-[#FBBF24]', bar: 'from-[#D97706] to-[#FBBF24]', glare: 'coral' as const },
          { label: 'Returned Items', value: returnedCount, tone: 'text-[#34D399]', bar: 'from-[#059669] to-[#2DD4BF]', glare: 'emerald' as const },
        ].map((kpi) => (
          <TiltCard3D
            key={kpi.label}
            maxTilt={5.5}
            glareTone={kpi.glare}
            className="rounded-xl border border-[#22336B] bg-[#101936] shadow-lg shadow-black/25 hover:border-[#3B82F6]/65"
          >
            <div className={`h-1 w-full bg-gradient-to-r ${kpi.bar}`} />
            <div className="px-4 py-3">
              <p className="text-xs font-semibold text-slate-400">{kpi.label}</p>
              <p className={`mt-1 font-mono text-2xl font-extrabold tabular-nums ${kpi.tone}`}>
                {kpi.value}
              </p>
            </div>
          </TiltCard3D>
        ))}
      </section>

      {/* Admin Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#22336B] bg-[#0B122B] p-1 w-fit" role="tablist">
        {[
          { id: 'claims' as const, label: `Claims Verification (${pendingClaimsCount})` },
          { id: 'engine' as const, label: 'Matching Thresholds' },
          { id: 'workspace' as const, label: 'Sheets, Gmail & Categories' },
          { id: 'java' as const, label: 'Java Maven & MySQL Blueprint' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={adminTab === tab.id}
            onClick={() => setAdminTab(tab.id)}
            className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              adminTab === tab.id
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CLAIMS VERIFICATION */}
      {adminTab === 'claims' && (
        <section aria-label="Ownership claim verification queue" className="space-y-4">
          {claims.length === 0 ? (
            <div className="rounded-xl border border-[#22336B] bg-[#101936] p-8 text-center text-sm text-slate-400">
              No ownership claims have been submitted yet.
            </div>
          ) : (
            claims.map((claim) => {
              const targetItem = items.find((i) => i.id === claim.itemId);
              const noteDraft = notesByClaim[claim.id] ?? claim.adminNotes ?? '';
              return (
                <article
                  key={claim.id}
                  className="rounded-xl border border-[#22336B] bg-[#101936] p-5 space-y-4 shadow-lg shadow-black/25"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1E2E61] pb-3">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        {claim.itemName} — Claim by {claim.claimantName}
                      </h2>
                      <p className="text-xs text-slate-400">
                        {claim.claimantEmail} · Submitted {claim.createdAt.slice(0, 10)}
                        {typeof claim.matchScore === 'number'
                          ? ` · Engine score ${claim.matchScore}%`
                          : ''}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold uppercase text-[#38BDF8]">
                      Status: {claim.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Side-by-side Private Verification Check */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border border-[#22336B] bg-[#0B122B] p-3.5 text-xs">
                      <p className="font-semibold text-white">
                        Claimant&apos;s Private Verification Answer
                      </p>
                      <p className="mt-1.5 leading-relaxed text-slate-300">
                        {claim.verificationAnswer}
                      </p>
                      {claim.uniqueMarks && (
                        <p className="mt-1.5 text-slate-400">Unique marks: {claim.uniqueMarks}</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#2A428A] bg-[#12204B] p-3.5 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-[#38BDF8]">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Admin-Only Private Record on Found Item</span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-slate-200">
                        {targetItem?.privateCharacteristics ||
                          'Stored privately in /items/{id}/privateDetails/secret (inspect physical tag at Campus Security Desk).'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex-1">
                      <label
                        htmlFor={`admin-note-${claim.id}`}
                        className="block text-xs font-medium text-slate-300"
                      >
                        Verification / Handover Note
                      </label>
                      <input
                        id={`admin-note-${claim.id}`}
                        type="text"
                        value={noteDraft}
                        onChange={(e) =>
                          setNotesByClaim((prev) => ({ ...prev, [claim.id]: e.target.value }))
                        }
                        placeholder="e.g., Student ID checked; approved for pickup at Library Desk"
                        className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={claim.status === 'approved' || claim.status === 'handed_over'}
                        onClick={() =>
                          onUpdateClaimStatus(
                            claim,
                            'approved',
                            noteDraft || 'Ownership verified. Ready for pickup.'
                          )
                        }
                        className="whitespace-nowrap rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {claim.status === 'approved' ? 'Approved' : 'Approve Claim'}
                      </button>
                      <button
                        type="button"
                        disabled={claim.status === 'handed_over'}
                        onClick={() =>
                          onUpdateClaimStatus(
                            claim,
                            'handed_over',
                            noteDraft || 'Item physically handed over to verified student.'
                          )
                        }
                        className="whitespace-nowrap rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14B8A6] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {claim.status === 'handed_over' ? 'Returned' : 'Mark Returned'}
                      </button>
                      <button
                        type="button"
                        disabled={claim.status === 'handed_over' || claim.status === 'rejected'}
                        onClick={() =>
                          onUpdateClaimStatus(
                            claim,
                            'rejected',
                            noteDraft || 'Verification details did not match.'
                          )
                        }
                        className="whitespace-nowrap rounded-lg border border-[#FF5733]/50 bg-[#2B151D] px-3.5 py-2 text-xs font-semibold text-[#FF7A5C] hover:bg-[#3A1B25] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMailTo(claim.claimantEmail);
                          setMailSubject(`ReClaim Update: ${claim.itemName}`);
                          setMailBody(
                            `Hello ${claim.claimantName},\n\nYour ownership claim for "${claim.itemName}" has been updated by Campus Lost & Found.\n\nNotes: ${
                              noteDraft || 'Please visit the Campus Security Desk with your Student ID.'
                            }\n\nRegards,\nReClaim Administration`
                          );
                          setAdminTab('workspace');
                        }}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8] hover:text-white"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Email Student</span>
                      </button>
                    </div>
                  </div>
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
          className="rounded-xl border border-[#22336B] bg-[#101936] p-6 space-y-6 shadow-lg shadow-black/25"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1E2E61] pb-4">
            <div className="flex items-center gap-2.5">
              <Sliders className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-white">
                  Text Matching Weights &amp; Classification Thresholds
                </h2>
                <p className="text-xs text-slate-400">
                  Adjust factor weights and tier cutoffs. Changes immediately recalculate all live
                  campus matches.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDraftConfig(DEFAULT_MATCHING_CONFIG)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-white">Weighted Factors</h3>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    weightSum === 100 ? 'text-[#2DD4BF]' : 'text-[#FBBF24]'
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
                    <label htmlFor={`slider-${key}`} className="font-medium text-slate-300">
                      {label}
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-[#38BDF8]">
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
                    className="mt-1.5 w-full accent-[#38BDF8]"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-5 lg:border-l lg:border-[#1E2E61] lg:pl-6">
              <h3 className="text-sm font-bold text-white">Match Tier Thresholds</h3>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-high" className="font-medium text-slate-300">
                    High Potential Match Minimum Score
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#2DD4BF]">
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
                  className="mt-1.5 w-full accent-[#2DD4BF]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-possible" className="font-medium text-slate-300">
                    Possible Match Minimum Score
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#FBBF24]">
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
                  className="mt-1.5 w-full accent-[#FBBF24]"
                />
              </div>

              <div className="rounded-lg border border-[#22336B] bg-[#0B122B] p-3.5 text-xs text-slate-300 leading-relaxed">
                <strong className="text-white">Secondary Image Safeguard:</strong> Optional
                visual histogram similarity is capped at +5 supplementary points and only applies
                when the primary text score is already ≥ 40%. Photographs can never override text
                matching.
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="rounded-lg bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6]"
                >
                  Apply &amp; Save Thresholds
                </button>
                {configSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2DD4BF]">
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
          {/* Google Workspace Integration Card */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-[#22336B] bg-[#101936] p-6 space-y-5 shadow-lg shadow-black/25">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2E61] pb-4">
                <div>
                  <h2 className="text-base font-bold text-white">
                    Google Sheets &amp; Gmail Workspace Actions
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {workspaceConnected
                      ? `Connected as ${workspaceEmail || 'Google Workspace user'} (in-memory token only).`
                      : 'Sign in with Google to export campus audit spreadsheets and dispatch real Gmail updates.'}
                  </p>
                </div>
                {workspaceConnected ? (
                  <button
                    type="button"
                    onClick={onDisconnectWorkspace}
                    className="rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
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

              {/* Action 1: Export to Google Sheets */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#22336B] bg-[#0B122B] p-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <FileSpreadsheet className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>Export Campus Log to Google Sheets</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Creates a 3-tab Google Spreadsheet with {items.length} reports,{' '}
                    {matches.length} scored matches, and {claims.length} ownership claims.
                  </p>
                  {lastSpreadsheetUrl && (
                    <a
                      href={lastSpreadsheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#38BDF8] hover:underline"
                    >
                      <span>Open latest exported Google Sheet</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onRequestSheetsExport}
                  className="whitespace-nowrap shrink-0 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14B8A6]"
                >
                  Export to Sheets
                </button>
              </div>

              {/* Action 2: Send Notification via Gmail */}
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
                className="space-y-3 border-t border-[#1E2E61] pt-4"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Mail className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>Send Claim or Match Notification via Gmail</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gmail-to" className="block text-xs font-medium text-slate-300">
                      Recipient Email
                    </label>
                    <input
                      id="gmail-to"
                      type="email"
                      required
                      value={mailTo}
                      onChange={(e) => setMailTo(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="gmail-subject" className="block text-xs font-medium text-slate-300">
                      Subject
                    </label>
                    <input
                      id="gmail-subject"
                      type="text"
                      required
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="gmail-body" className="block text-xs font-medium text-slate-300">
                    Message Body
                  </label>
                  <textarea
                    id="gmail-body"
                    rows={4}
                    required
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    Always asks for explicit confirmation before dispatching via Gmail.
                  </span>
                  <button
                    type="submit"
                    className="whitespace-nowrap shrink-0 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6]"
                  >
                    Review &amp; Send Email
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right: Campus Categories Manager */}
          <div className="lg:col-span-5 rounded-xl border border-[#22336B] bg-[#101936] p-6 space-y-4 shadow-lg shadow-black/25">
            <h2 className="text-base font-bold text-white">Campus Item Categories</h2>
            <form onSubmit={handleCreateCategory} className="space-y-2.5 border-b border-[#1E2E61] pb-4">
              <div>
                <label htmlFor="cat-name" className="block text-xs font-medium text-slate-300">
                  New Category Name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g., Musical Instruments"
                  className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-300">
                  Short Description
                </label>
                <input
                  id="cat-desc"
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="e.g., Guitars, cases, reeds, and tuners"
                  className="mt-1 w-full rounded-lg border border-[#273A75] bg-[#0A1026] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5733] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E6411F]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Category</span>
              </button>
            </form>

            <ul className="divide-y divide-[#1C2A57]">
              {categories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{cat.name}</p>
                    {cat.description && (
                      <p className="text-[11px] text-slate-400 truncate">{cat.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCategory(cat.id)}
                    className={`whitespace-nowrap shrink-0 text-xs font-semibold ${
                      cat.active ? 'text-[#2DD4BF]' : 'text-slate-500'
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

      {/* TAB 4: JAVA MAVEN / SERVLET / MYSQL BLUEPRINT */}
      {adminTab === 'java' && (
        <section
          aria-label="Java Maven Servlet and MySQL reference blueprint"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-[#22336B] bg-[#101936] p-5 shadow-lg shadow-black/25">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Code2 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                <span>Maven Project Structure</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Eclipse IDE + Apache Tomcat 10 + JDBC + MySQL 8 (`reclaim_db`) reference files.
              </p>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#1E2E61] bg-[#070B1A] p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                {JAVA_PROJECT_TREE}
              </pre>
            </div>

            <div className="rounded-xl border border-[#22336B] bg-[#101936] p-3 space-y-1 shadow-lg shadow-black/25">
              {JAVA_BLUEPRINT_FILES.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedBlueprintId(file.id)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                    selectedBlueprint.id === file.id
                      ? 'bg-[#2563EB]/25 text-white border border-[#3B82F6]/50'
                      : 'text-slate-300 hover:bg-[#17244D]'
                  }`}
                >
                  <p className="font-mono text-xs font-semibold truncate">{file.path}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{file.category}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-[#22336B] bg-[#101936] p-5 flex flex-col shadow-lg shadow-black/25">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2E61] pb-3">
              <div>
                <h2 className="font-mono text-sm font-bold text-white">
                  {selectedBlueprint.path}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">{selectedBlueprint.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCode(selectedBlueprint.id, selectedBlueprint.content)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
                >
                  {copiedId === selectedBlueprint.id ? (
                    <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3B82F6]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            <pre className="mt-4 max-h-[560px] overflow-auto rounded-lg border border-[#1E2E61] bg-[#070B1A] p-4 font-mono text-xs leading-relaxed text-slate-100">
              {selectedBlueprint.content}
            </pre>
          </div>
        </section>
      )}
    </main>
  );
};

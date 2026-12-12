import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AdminRecord,
  CampusItem,
  CampusZoneId,
  DEFAULT_MATCHING_CONFIG,
  HandoverVerificationInput,
  ItemCategory,
  ItemReportType,
  MatchResult,
  MatchingConfig,
  OwnershipClaim,
  UserNotification,
  UserProfile,
} from './types/reclaim';
import { SEED_CATEGORIES, SEED_CLAIMS, SEED_ITEMS, SEED_NOTIFICATIONS } from './data/seedData';
import { computeAllMatches, findMatchesForItem } from './utils/matchingEngine';
import {
  buildHandoverAuditNote,
  canAccessClaim,
  canAccessNotification,
  evaluateAdminAccess,
  validateClaimTransition,
} from './utils/adminSecurity';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  checkIsRegisteredAdmin,
  createCampusItemReport,
  createCategoryInFirestore,
  createNotificationInFirestore,
  createOwnershipClaim,
  fetchMatchingConfigFromFirestore,
  fetchPrivateItemCharacteristics,
  fetchUserProfile,
  grantAdminAccessInFirestore,
  revokeAdminAccessInFirestore,
  saveMatchingConfigInFirestore,
  saveUserProfile,
  signInWithFirebaseGoogle,
  signOutFirebase,
  subscribeAdmins,
  subscribeAuth,
  subscribeCampusItems,
  subscribeClaims,
  subscribeNotifications,
  updateClaimStatusInFirestore,
} from './lib/firebase';
import {
  connectWorkspaceWithGoogle,
  disconnectWorkspace,
  exportCampusReportToSheets,
  getWorkspaceAccessToken,
  initWorkspaceAuth,
  sendNotificationEmailViaGmail,
} from './lib/workspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ActiveRoute, Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { SearchMatchesView } from './components/SearchMatchesView';
import { CampusMap3D } from './components/CampusMap3D';
import { ClaimsNotificationsView } from './components/ClaimsNotificationsView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ReportFormModal } from './components/ReportFormModal';
import { ClaimModal } from './components/ClaimModal';
import { ProfileModal } from './components/ProfileModal';
import { ConfirmWorkspaceModal } from './components/ConfirmWorkspaceModal';
import { SmoothCursor } from './components/SmoothCursor';
import { ReClaimLogo } from './components/ReClaimLogo';
import { OpeningSplash } from './components/OpeningSplash';
import { motion } from 'motion/react';

type PendingWorkspaceAction =
  | { type: 'sheets' }
  | { type: 'gmail'; to: string; subject: string; body: string }
  | null;

export default function App() {
  const [showOpeningSplash, setShowOpeningSplash] = useState(true);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  const [searchZoneFilter, setSearchZoneFilter] = useState<CampusZoneId | 'all'>('all');

  // Auth, Profile & Authoritative Admin Registry state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminRegistryVerified, setAdminRegistryVerified] = useState(false);
  const [adminCheckPending, setAdminCheckPending] = useState(false);
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);

  // Google Workspace OAuth state (in-memory only)
  const [workspaceConnected, setWorkspaceConnected] = useState(false);
  const [workspaceEmail, setWorkspaceEmail] = useState<string | null>(null);
  const [lastSpreadsheetUrl, setLastSpreadsheetUrl] = useState<string | null>(null);
  const [pendingWorkspaceAction, setPendingWorkspaceAction] =
    useState<PendingWorkspaceAction>(null);
  const [workspaceBusy, setWorkspaceBusy] = useState(false);

  // Core Domain State (Seeded deterministically, seamlessly merged with live Firestore docs)
  const [localItems, setLocalItems] = useState<CampusItem[]>(SEED_ITEMS);
  const [firestoreItems, setFirestoreItems] = useState<CampusItem[]>([]);
  const [localClaims, setLocalClaims] = useState<OwnershipClaim[]>(SEED_CLAIMS);
  const [firestoreClaims, setFirestoreClaims] = useState<OwnershipClaim[]>([]);
  const [localNotifications, setLocalNotifications] =
    useState<UserNotification[]>(SEED_NOTIFICATIONS);
  const [firestoreNotifications, setFirestoreNotifications] = useState<UserNotification[]>([]);
  const [categories, setCategories] = useState<ItemCategory[]>(SEED_CATEGORIES);
  const [matchingConfig, setMatchingConfig] = useState<MatchingConfig>(DEFAULT_MATCHING_CONFIG);

  // Modals & Banner Feedback
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalType, setReportModalType] = useState<ItemReportType>('lost');
  const [claimModalTargetItem, setClaimModalTargetItem] = useState<CampusItem | null>(null);
  const [claimModalTargetMatch, setClaimModalTargetMatch] = useState<MatchResult | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const adminAccess = useMemo(
    () =>
      evaluateAdminAccess({
        isAuthReady: authReady,
        adminCheckPending,
        userEmail: firebaseUser?.email,
        emailVerified: Boolean(firebaseUser?.emailVerified),
        hasAdminRecord: adminRegistryVerified,
        bootstrappedAdminEmail: BOOTSTRAPPED_ADMIN_EMAIL,
      }),
    [authReady, adminCheckPending, firebaseUser, adminRegistryVerified]
  );

  const isAdmin = adminAccess.allowed;

  // Subscribe to Firebase Auth & Workspace Auth
  useEffect(() => {
    const unsubAuth = subscribeAuth(async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setAdminCheckPending(true);
        const [profResult, adminResult] = await Promise.allSettled([
          fetchUserProfile(user.uid),
          checkIsRegisteredAdmin(user.uid),
        ]);
        setProfile(profResult.status === 'fulfilled' ? profResult.value : null);
        setAdminRegistryVerified(
          adminResult.status === 'fulfilled' ? Boolean(adminResult.value) : false
        );
        setAdminCheckPending(false);

        const remoteConfig = await fetchMatchingConfigFromFirestore();
        if (remoteConfig) setMatchingConfig(remoteConfig);
      } else {
        setProfile(null);
        setAdminRegistryVerified(false);
        setAdminCheckPending(false);
        setAdminsList([]);
        setFirestoreItems([]);
        setFirestoreClaims([]);
        setFirestoreNotifications([]);
      }
    });

    const unsubWorkspace = initWorkspaceAuth(
      (user) => {
        setWorkspaceConnected(true);
        setWorkspaceEmail(user.email || null);
      },
      () => {
        setWorkspaceConnected(false);
        setWorkspaceEmail(null);
      }
    );

    return () => {
      unsubAuth();
      unsubWorkspace();
    };
  }, []);

  // Attach Firestore listeners strictly after auth is ready & user is authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const unsubItems = subscribeCampusItems(
      (docs) => setFirestoreItems(docs),
      () => {
        // Keep seed items available if permissions or offline state blocks snapshot
      }
    );
    const unsubClaims = subscribeClaims(
      firebaseUser.uid,
      isAdmin,
      (docs) => setFirestoreClaims(docs),
      () => {}
    );
    const unsubNotifs = subscribeNotifications(
      firebaseUser.uid,
      (docs) => setFirestoreNotifications(docs),
      () => {}
    );
    const unsubAdmins = isAdmin
      ? subscribeAdmins(
          (docs) => setAdminsList(docs),
          () => {}
        )
      : () => {};

    return () => {
      unsubItems();
      unsubClaims();
      unsubNotifs();
      unsubAdmins();
    };
  }, [authReady, firebaseUser, isAdmin]);

  // Combine Firestore live docs with local/seed catalog (deduped by id)
  const items = useMemo(() => {
    const map = new Map<string, CampusItem>();
    for (const item of localItems) map.set(item.id, item);
    for (const item of firestoreItems) map.set(item.id, item);
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [localItems, firestoreItems]);

  // Strict privacy isolation: never leak claims to unauthenticated users or other students
  const allMergedClaims = useMemo(() => {
    const map = new Map<string, OwnershipClaim>();
    for (const c of localClaims) map.set(c.id, c);
    for (const c of firestoreClaims) map.set(c.id, c);
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [localClaims, firestoreClaims]);

  const visibleClaims = useMemo(
    () =>
      allMergedClaims.filter((c) =>
        canAccessClaim(c, { uid: firebaseUser?.uid ?? null, isAdmin })
      ),
    [allMergedClaims, firebaseUser?.uid, isAdmin]
  );

  const adminClaims = useMemo(() => (isAdmin ? allMergedClaims : []), [isAdmin, allMergedClaims]);

  const notifications = useMemo(() => {
    const map = new Map<string, UserNotification>();
    for (const n of localNotifications) map.set(n.id, n);
    for (const n of firestoreNotifications) map.set(n.id, n);
    return Array.from(map.values())
      .filter((n) => canAccessNotification(n, { uid: firebaseUser?.uid ?? null, isAdmin }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [localNotifications, firestoreNotifications, firebaseUser?.uid, isAdmin]);

  // Run intelligent text-based matching engine dynamically across all active lost & found reports
  const matches = useMemo(() => computeAllMatches(items, matchingConfig), [items, matchingConfig]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const showNotice = (tone: 'success' | 'info' | 'error', text: string) => {
    setBannerNotice({ tone, text });
    window.setTimeout(() => {
      setBannerNotice((cur) => (cur?.text === text ? null : cur));
    }, 6500);
  };

  // Report submission handler (writes to Firestore if signed in, updates local state immediately)
  const handleSubmitReport = async (data: {
    type: ItemReportType;
    itemName: string;
    category: string;
    description: string;
    location: string;
    campusZone: CampusZoneId;
    dateOccurred: string;
    approxTime: string;
    identifyingCharacteristics: string;
    hasPhoto: boolean;
    photoUrl?: string;
    visualSignature?: string;
  }) => {
    const nowIso = new Date().toISOString();
    const reporterName =
      profile?.displayName || firebaseUser?.displayName || 'Campus Student (Preview)';
    let newId = `${data.type}-${Date.now()}`;

    if (firebaseUser) {
      newId = await createCampusItemReport(firebaseUser, reporterName, data);
    }

    const createdItem: CampusItem = {
      id: newId,
      type: data.type,
      itemName: data.itemName,
      category: data.category,
      description: data.description,
      location: data.location,
      campusZone: data.campusZone,
      dateOccurred: data.dateOccurred,
      approxTime: data.approxTime || undefined,
      status: 'open',
      hasPhoto: data.hasPhoto,
      photoUrl: data.photoUrl,
      visualSignature: data.visualSignature,
      reporterId: firebaseUser?.uid || 'local-student',
      reporterName,
      privateCharacteristics: data.identifyingCharacteristics || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const nextItems = [createdItem, ...items];
    setLocalItems((prev) => [createdItem, ...prev]);

    // Immediately run the text matching engine for this newly reported item
    const itemMatches = findMatchesForItem(createdItem, nextItems, matchingConfig);
    const best = itemMatches[0];

    if (best && best.tier !== 'low') {
      const notifTitle = `${best.tierLabel} (${best.finalScore}%)`;
      const notifMsg = `ReClaim text engine matched "${createdItem.itemName}" with "${
        createdItem.type === 'lost' ? best.foundItem.itemName : best.lostItem.itemName
      }".`;
      const newNotif: UserNotification = {
        id: `notif-${Date.now()}`,
        userId: firebaseUser?.uid || 'local-student',
        title: notifTitle,
        message: notifMsg,
        kind: 'match',
        relatedItemId: createdItem.id,
        read: false,
        createdAt: nowIso,
      };
      setLocalNotifications((prev) => [newNotif, ...prev]);
      if (firebaseUser) {
        await createNotificationInFirestore(firebaseUser.uid, {
          title: notifTitle,
          message: notifMsg,
          kind: 'match',
          relatedItemId: createdItem.id,
        }).catch(() => {});
      }
      showNotice(
        'success',
        `Report submitted. Intelligent text engine found a ${best.finalScore}% ${best.tierLabel.toLowerCase()}!`
      );
      setActiveRoute('search');
    } else {
      showNotice('success', `${data.type === 'lost' ? 'Lost' : 'Found'} report "${data.itemName}" submitted.`);
      setActiveRoute('search');
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithFirebaseGoogle();
      showNotice('success', 'Signed in with Google.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutFirebase();
    showNotice('info', 'Signed out of ReClaim.');
  };

  // Ownership claim submission handler (requires authenticated campus account)
  const handleSubmitClaim = async (data: {
    itemId: string;
    matchedItemId?: string;
    itemName: string;
    verificationAnswer: string;
    uniqueMarks: string;
    matchScore?: number;
  }) => {
    if (!firebaseUser) {
      showNotice('error', 'Please sign in with your verified Google account to submit an ownership claim.');
      throw new Error('Authentication required to submit an ownership claim.');
    }

    const nowIso = new Date().toISOString();
    const claimantName =
      profile?.displayName || firebaseUser.displayName || 'Campus Member';
    const claimantEmail = firebaseUser.email || 'student@campus.edu';
    let claimId = `claim-${Date.now()}`;

    // Only write to Firestore when target item exists in Firestore (not a seed-only item)
    const existsInFirestore = firestoreItems.some((i) => i.id === data.itemId);
    if (existsInFirestore) {
      claimId = await createOwnershipClaim(firebaseUser, claimantName, data);
    }

    const newClaim: OwnershipClaim = {
      id: claimId,
      itemId: data.itemId,
      matchedItemId: data.matchedItemId,
      itemName: data.itemName,
      claimantId: firebaseUser.uid,
      claimantName,
      claimantEmail,
      verificationAnswer: data.verificationAnswer,
      uniqueMarks: data.uniqueMarks || undefined,
      matchScore: data.matchScore,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setLocalClaims((prev) => [newClaim, ...prev]);
    setLocalNotifications((prev) => [
      {
        id: `notif-claim-${Date.now()}`,
        userId: firebaseUser.uid,
        title: 'Ownership Claim Submitted',
        message: `Your private verification details for "${data.itemName}" are queued for Campus Administrator review.`,
        kind: 'claim',
        relatedItemId: data.itemId,
        read: false,
        createdAt: nowIso,
      },
      ...prev,
    ]);
    showNotice('success', `Claim submitted for "${data.itemName}". Pending verified admin review.`);
  };

  // Admin claim review & audited physical handover handler (strictly guarded)
  const handleUpdateClaimStatus = async (
    claim: OwnershipClaim,
    status: OwnershipClaim['status'],
    verification: HandoverVerificationInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin || !firebaseUser) {
      const msg = 'Verified Campus Administrator sign-in is required to authenticate claims or complete handovers.';
      showNotice('error', msg);
      return { ok: false, error: msg };
    }

    const transition = validateClaimTransition(claim.status, status, verification);
    if (!transition.valid) {
      return { ok: false, error: transition.error };
    }

    const nowIso = new Date().toISOString();
    const auditNote = buildHandoverAuditNote({
      adminEmail: firebaseUser.email || firebaseUser.uid,
      verifiedStudentId: verification.verifiedStudentId,
      note: verification.adminNotes,
      nextStatus: status,
      timestampIso: nowIso,
    });

    const isFirestoreClaim = firestoreClaims.some((c) => c.id === claim.id);
    if (isFirestoreClaim) {
      await updateClaimStatusInFirestore(claim, status, auditNote);
    }

    setLocalClaims((prev) =>
      prev.map((c) =>
        c.id === claim.id ? { ...c, status, adminNotes: auditNote, updatedAt: nowIso } : c
      )
    );

    if (status === 'handed_over' || status === 'approved') {
      const nextItemStatus = status === 'handed_over' ? 'returned' : 'claimed';
      setLocalItems((prev) =>
        prev.map((item) =>
          item.id === claim.itemId || item.id === claim.matchedItemId
            ? { ...item, status: nextItemStatus, updatedAt: nowIso }
            : item
        )
      );
    }

    const notifKind = status === 'handed_over' ? 'returned' : 'approval';
    const notifTitle =
      status === 'handed_over'
        ? `Handover Completed: ${claim.itemName}`
        : status === 'approved'
        ? `Ownership Verified: ${claim.itemName}`
        : `Claim Declined: ${claim.itemName}`;

    if (isFirestoreClaim) {
      await createNotificationInFirestore(claim.claimantId, {
        title: notifTitle,
        message: auditNote,
        kind: notifKind,
        relatedItemId: claim.itemId,
      }).catch(() => {});
    }

    setLocalNotifications((prev) => [
      {
        id: `notif-status-${Date.now()}`,
        userId: claim.claimantId,
        title: notifTitle,
        message: auditNote,
        kind: notifKind,
        relatedItemId: claim.itemId,
        read: false,
        createdAt: nowIso,
      },
      ...prev,
    ]);

    showNotice('success', `${notifTitle} — audited campus records updated.`);
    return { ok: true };
  };

  const handleUpdateMatchingConfig = async (next: MatchingConfig) => {
    if (!isAdmin || !firebaseUser) {
      showNotice('error', 'Administrator clearance is required to modify matching thresholds.');
      return;
    }
    setMatchingConfig(next);
    await saveMatchingConfigInFirestore(next, firebaseUser.email || firebaseUser.uid).catch(
      () => {}
    );
    showNotice('info', 'Text matching weights and tier thresholds updated across all matches.');
  };

  const handleAddCategory = async (name: string, description: string) => {
    if (!isAdmin || !firebaseUser) {
      showNotice('error', 'Administrator clearance is required to manage categories.');
      return;
    }
    const nowIso = new Date().toISOString();
    await createCategoryInFirestore(name, description).catch(() => {});
    setCategories((prev) => [
      ...prev,
      { id: `cat-${Date.now()}`, name, description, active: true, createdAt: nowIso },
    ]);
    showNotice('success', `Category "${name}" added.`);
  };

  const handleToggleCategory = (id: string) => {
    if (!isAdmin) {
      showNotice('error', 'Administrator clearance is required to modify categories.');
      return;
    }
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  };

  const handleGrantAdmin = async (uid: string, email: string) => {
    if (!isAdmin || !firebaseUser) {
      showNotice('error', 'Only verified Campus Administrators can authorize new administrators.');
      return;
    }
    await grantAdminAccessInFirestore(uid, email);
    showNotice('success', `Granted Campus Administrator access to ${email}.`);
  };

  const handleRevokeAdmin = async (uid: string) => {
    if (!isAdmin || !firebaseUser) {
      showNotice('error', 'Only verified Campus Administrators can revoke administrator access.');
      return;
    }
    if (uid === firebaseUser.uid) {
      showNotice('error', 'You cannot revoke your own active administrator session.');
      return;
    }
    await revokeAdminAccessInFirestore(uid);
    showNotice('info', 'Revoked delegated administrator record.');
  };

  const handleConnectWorkspace = async () => {
    if (!isAdmin) {
      showNotice('error', 'Administrator clearance is required for Google Workspace actions.');
      return;
    }
    try {
      const res = await connectWorkspaceWithGoogle();
      setWorkspaceConnected(true);
      setWorkspaceEmail(res.user.email || null);
      showNotice('success', `Connected Google Sheets & Gmail as ${res.user.email || 'Google user'}.`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Google Workspace sign-in was cancelled.'
      );
    }
  };

  const handleConfirmWorkspaceAction = async () => {
    if (!pendingWorkspaceAction) return;
    if (!isAdmin) {
      showNotice('error', 'Administrator clearance is required for Google Workspace actions.');
      setPendingWorkspaceAction(null);
      return;
    }
    let token = getWorkspaceAccessToken();
    if (!token) {
      try {
        const connected = await connectWorkspaceWithGoogle();
        token = connected.accessToken;
        setWorkspaceConnected(true);
        setWorkspaceEmail(connected.user.email || null);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Sign in with Google to authorize Sheets & Gmail.'
        );
        setPendingWorkspaceAction(null);
        return;
      }
    }

    setWorkspaceBusy(true);
    try {
      if (pendingWorkspaceAction.type === 'sheets') {
        const res = await exportCampusReportToSheets(token, items, matches, adminClaims);
        setLastSpreadsheetUrl(res.spreadsheetUrl);
        showNotice('success', 'Exported campus reports, matches, and claims to Google Sheets.');
      } else {
        await sendNotificationEmailViaGmail(token, {
          to: pendingWorkspaceAction.to,
          subject: pendingWorkspaceAction.subject,
          body: pendingWorkspaceAction.body,
        });
        showNotice('success', `Gmail notification sent to ${pendingWorkspaceAction.to}.`);
      }
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Google Workspace request failed.'
      );
    } finally {
      setWorkspaceBusy(false);
      setPendingWorkspaceAction(null);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-campus-canvas text-[#13221A]">
        <OpeningSplash
          visible={showOpeningSplash}
          onComplete={() => setShowOpeningSplash(false)}
        />
        <SmoothCursor />
        <Header
          activeRoute={activeRoute}
          onNavigate={(route) => {
            setActiveRoute(route);
            if (route !== 'search') setSearchZoneFilter('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          firebaseUser={firebaseUser}
          profile={profile}
          unreadNotifications={unreadNotifications}
          onOpenAuthModal={() => setProfileModalOpen(true)}
        />

        {bannerNotice && (
          <div
            role="status"
            className={`fixed top-[72px] left-1/2 z-40 flex max-w-xl -translate-x-1/2 items-center gap-3 rounded-lg border px-4 py-2 text-xs font-medium shadow-lg ${
              bannerNotice.tone === 'success'
                ? 'border-[#15803D]/35 bg-[#DCFCE7] text-[#14532D]'
                : bannerNotice.tone === 'error'
                ? 'border-[#BE123C]/35 bg-[#FFE4E6] text-[#881337]'
                : 'border-[#0369A1]/35 bg-[#E0F2FE] text-[#0C4A6E]'
            }`}
          >
            <span>{bannerNotice.text}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold opacity-75 hover:opacity-100"
            >
              ×
            </button>
          </div>
        )}

        <motion.div
          key={activeRoute}
          initial={activeRoute === 'map' ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1"
        >
          {activeRoute === 'home' && (
            <HomeView
              items={items}
              matches={matches}
              onReportLost={() => {
                setReportModalType('lost');
                setReportModalOpen(true);
              }}
              onReportFound={() => {
                setReportModalType('found');
                setReportModalOpen(true);
              }}
              onOpenSearch={() => setActiveRoute('search')}
              onOpen3DMap={() => setActiveRoute('map')}
              onSelectMatchForClaim={(match) => {
                setClaimModalTargetMatch(match);
                setClaimModalTargetItem(null);
              }}
              onSelectItemForClaim={(item) => {
                setClaimModalTargetItem(item);
                setClaimModalTargetMatch(null);
              }}
            />
          )}

          {activeRoute === 'search' && (
            <SearchMatchesView
              items={items}
              matches={matches}
              categories={categories}
              matchingConfig={matchingConfig}
              initialZoneFilter={searchZoneFilter}
              onClearZoneFilter={() => setSearchZoneFilter('all')}
              onSelectMatchForClaim={(match) => {
                setClaimModalTargetMatch(match);
                setClaimModalTargetItem(null);
              }}
              onSelectItemForClaim={(item) => {
                setClaimModalTargetItem(item);
                setClaimModalTargetMatch(null);
              }}
              onReportLost={() => {
                setReportModalType('lost');
                setReportModalOpen(true);
              }}
              onReportFound={() => {
                setReportModalType('found');
                setReportModalOpen(true);
              }}
            />
          )}

          {activeRoute === 'map' && (
            <CampusMap3D
              items={items}
              onInspectZoneItems={(zoneId) => {
                setSearchZoneFilter(zoneId);
                setActiveRoute('search');
              }}
              onSelectItemForClaim={(item) => {
                setClaimModalTargetItem(item);
                setClaimModalTargetMatch(null);
              }}
            />
          )}

          {activeRoute === 'claims' && (
            <ClaimsNotificationsView
              isSignedIn={Boolean(firebaseUser)}
              isAdmin={isAdmin}
              userEmail={firebaseUser?.email ?? null}
              authLoading={authLoading}
              claims={visibleClaims}
              notifications={notifications}
              onSignInGoogle={handleGoogleSignIn}
              onMarkNotificationRead={(id) =>
                setLocalNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, read: true } : n))
                )
              }
              onMarkAllRead={() =>
                setLocalNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
              }
              onBrowseMatches={() => setActiveRoute('search')}
              onOpenAdminConsole={() => setActiveRoute('admin')}
            />
          )}

          {activeRoute === 'admin' && (
            <AdminDashboardView
              items={items}
              matches={matches}
              claims={adminClaims}
              categories={categories}
              matchingConfig={matchingConfig}
              adminAccess={adminAccess}
              adminEmail={firebaseUser?.email ?? null}
              currentUserUid={firebaseUser?.uid ?? null}
              authLoading={authLoading}
              adminsList={adminsList}
              bootstrappedAdminEmail={BOOTSTRAPPED_ADMIN_EMAIL}
              workspaceConnected={workspaceConnected}
              workspaceEmail={workspaceEmail}
              lastSpreadsheetUrl={lastSpreadsheetUrl}
              onSignInGoogle={handleGoogleSignIn}
              onSignOut={handleGoogleSignOut}
              onReturnHome={() => setActiveRoute('home')}
              onLoadPrivateRecord={fetchPrivateItemCharacteristics}
              onGrantAdmin={handleGrantAdmin}
              onRevokeAdmin={handleRevokeAdmin}
              onConnectWorkspace={handleConnectWorkspace}
              onDisconnectWorkspace={async () => {
                if (!isAdmin) return;
                await disconnectWorkspace();
                setWorkspaceConnected(false);
                setWorkspaceEmail(null);
                showNotice('info', 'Disconnected Google Sheets & Gmail session.');
              }}
              onRequestSheetsExport={() => {
                if (!isAdmin) {
                  showNotice('error', 'Administrator clearance is required to export campus logs.');
                  return;
                }
                setPendingWorkspaceAction({ type: 'sheets' });
              }}
              onRequestSendEmail={(payload) => {
                if (!isAdmin) {
                  showNotice('error', 'Administrator clearance is required to send Gmail alerts.');
                  return;
                }
                setPendingWorkspaceAction({ type: 'gmail', ...payload });
              }}
              onUpdateClaimStatus={handleUpdateClaimStatus}
              onUpdateMatchingConfig={handleUpdateMatchingConfig}
              onAddCategory={handleAddCategory}
              onToggleCategory={handleToggleCategory}
            />
          )}
        </motion.div>

        {activeRoute !== 'map' && (
          <footer className="mt-12 border-t border-[#D5E0D7] bg-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#4A5D52] sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-2.5 font-medium text-[#13221A]">
                <ReClaimLogo size="sm" />
                <span className="text-[#CBD7CE]" aria-hidden="true">
                  —
                </span>
                <span className="text-[#4A5D52]">
                  Intelligent Campus Lost &amp; Found Management System
                </span>
              </div>
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveRoute('search');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="font-medium transition-colors hover:text-[#15803D]"
                >
                  Search &amp; Matches
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveRoute('map');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="font-medium transition-colors hover:text-[#15803D]"
                >
                  3D Campus Map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveRoute('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="font-medium transition-colors hover:text-[#15803D]"
                >
                  Admin &amp; Java Blueprint
                </button>
              </div>
            </div>
          </footer>
        )}

        {/* Modals */}
        <ReportFormModal
          open={reportModalOpen}
          initialType={reportModalType}
          categories={categories}
          isSignedIn={Boolean(firebaseUser)}
          onClose={() => setReportModalOpen(false)}
          onSubmitReport={handleSubmitReport}
        />

        <ClaimModal
          open={Boolean(claimModalTargetItem || claimModalTargetMatch)}
          isSignedIn={Boolean(firebaseUser)}
          authLoading={authLoading}
          targetItem={claimModalTargetItem}
          targetMatch={claimModalTargetMatch}
          onSignInGoogle={handleGoogleSignIn}
          onClose={() => {
            setClaimModalTargetItem(null);
            setClaimModalTargetMatch(null);
          }}
          onSubmitClaim={handleSubmitClaim}
        />

        <ProfileModal
          open={profileModalOpen}
          firebaseUser={firebaseUser}
          profile={profile}
          isAdmin={isAdmin}
          authLoading={authLoading}
          onClose={() => setProfileModalOpen(false)}
          onSignInGoogle={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          onSaveProfile={async (input) => {
            if (!firebaseUser) return;
            await saveUserProfile(firebaseUser, input, profile);
            const updated = await fetchUserProfile(firebaseUser.uid);
            setProfile(updated);
          }}
        />

        <ConfirmWorkspaceModal
          open={Boolean(pendingWorkspaceAction)}
          title={
            pendingWorkspaceAction?.type === 'sheets'
              ? 'Create & Populate Google Sheet?'
              : 'Send Email Notification via Gmail?'
          }
          description={
            pendingWorkspaceAction?.type === 'sheets'
              ? 'This will create a new Google Spreadsheet in your Google account containing ReClaim campus reports, match scores, and claim statuses.'
              : 'This will send a real email from your connected Gmail account to the recipient below.'
          }
          details={
            pendingWorkspaceAction?.type === 'sheets'
              ? [
                  `Tab 1 — Campus Reports: ${items.length} public lost & found rows (private verification clues excluded)`,
                  `Tab 2 — Intelligent Matches: ${Math.min(matches.length, 50)} scored text matches`,
                  `Tab 3 — Ownership Claims: ${adminClaims.length} claim records`,
                ]
              : pendingWorkspaceAction?.type === 'gmail'
              ? [
                  `To: ${pendingWorkspaceAction.to}`,
                  `Subject: ${pendingWorkspaceAction.subject}`,
                  `Preview: ${pendingWorkspaceAction.body.slice(0, 140)}…`,
                ]
              : []
          }
          confirmLabel={
            pendingWorkspaceAction?.type === 'sheets' ? 'Confirm & Export Sheet' : 'Confirm & Send Email'
          }
          isBusy={workspaceBusy}
          onConfirm={handleConfirmWorkspaceAction}
          onCancel={() => setPendingWorkspaceAction(null)}
        />
      </div>
    </ErrorBoundary>
  );
}

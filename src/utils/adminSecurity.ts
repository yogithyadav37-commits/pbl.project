import {
  ClaimStatus,
  FIELD_LIMITS,
  HandoverVerificationInput,
  OwnershipClaim,
  UserNotification,
} from '../types/reclaim';

export type AdminAccessStatus =
  | 'loading'
  | 'unauthenticated'
  | 'email_unverified'
  | 'forbidden'
  | 'authorized';

export interface AdminAccessEvaluation {
  allowed: boolean;
  status: AdminAccessStatus;
  reason: string;
}

export interface EvaluateAdminAccessParams {
  isAuthReady: boolean;
  adminCheckPending: boolean;
  userEmail: string | null | undefined;
  emailVerified: boolean;
  hasAdminRecord: boolean;
  bootstrappedAdminEmail: string;
}

/**
 * Evaluates whether the current viewer is a verified Campus Administrator.
 * Never trusts client-editable profile role fields; relies strictly on
 * verified Firebase Auth email matching the bootstrapped admin or a verified
 * /admins/{uid} Firestore record.
 */
export function evaluateAdminAccess(
  params: EvaluateAdminAccessParams
): AdminAccessEvaluation {
  if (!params.isAuthReady || params.adminCheckPending) {
    return {
      allowed: false,
      status: 'loading',
      reason: 'Verifying campus administrator credentials…',
    };
  }

  const normalizedUserEmail = params.userEmail?.trim().toLowerCase() ?? '';
  if (!normalizedUserEmail) {
    return {
      allowed: false,
      status: 'unauthenticated',
      reason:
        'Administrator sign-in is required to access the Lost & Found Claims Verification and Handover Console.',
    };
  }

  if (!params.emailVerified) {
    return {
      allowed: false,
      status: 'email_unverified',
      reason:
        'Your email address must be verified before campus administrator clearance can be granted.',
    };
  }

  const normalizedBootstrap = params.bootstrappedAdminEmail.trim().toLowerCase();
  const isBootstrapped = normalizedBootstrap.length > 0 && normalizedUserEmail === normalizedBootstrap;

  if (isBootstrapped || params.hasAdminRecord) {
    return {
      allowed: true,
      status: 'authorized',
      reason: isBootstrapped
        ? 'Verified Primary Campus Administrator'
        : 'Verified Campus Administrator (Admin Registry)',
    };
  }

  return {
    allowed: false,
    status: 'forbidden',
    reason:
      'Your signed-in account does not have Campus Administrator clearance. Only authorized administrators may review private clues or complete item handovers.',
  };
}

/**
 * Strict claim visibility isolation:
 * - Unauthenticated users see zero claims.
 * - Students see strictly their own claims (claimantId === uid).
 * - Verified Admins see all claims for ownership verification & handover.
 */
export function canAccessClaim(
  claim: Pick<OwnershipClaim, 'claimantId'>,
  viewer: { uid: string | null; isAdmin: boolean }
): boolean {
  if (viewer.isAdmin) return true;
  if (!viewer.uid) return false;
  return claim.claimantId === viewer.uid;
}

/**
 * Strict notification visibility isolation:
 * - Unauthenticated users see zero notifications.
 * - Signed-in users see strictly their own notifications (or verified admins see all).
 */
export function canAccessNotification(
  notification: Pick<UserNotification, 'userId'>,
  viewer: { uid: string | null; isAdmin: boolean }
): boolean {
  if (!viewer.uid) return false;
  if (viewer.isAdmin) return true;
  return notification.userId === viewer.uid;
}

export interface ClaimTransitionValidation {
  valid: boolean;
  error?: string;
}

/**
 * Enforces the ownership authentication & handover state machine.
 * Prevents self-approval, modifying immutable completed handovers,
 * reviving rejected claims, or completing handover without clue + ID verification.
 */
export function validateClaimTransition(
  currentStatus: ClaimStatus,
  nextStatus: ClaimStatus,
  verification: HandoverVerificationInput
): ClaimTransitionValidation {
  if (currentStatus === 'handed_over') {
    return {
      valid: false,
      error: 'This handover is already completed and locked for audit integrity.',
    };
  }

  if (currentStatus === 'rejected') {
    return {
      valid: false,
      error: 'Declined claims cannot be re-approved or handed over. A new claim is required.',
    };
  }

  if (nextStatus === currentStatus) {
    return {
      valid: false,
      error: 'This claim is already in the requested state.',
    };
  }

  if (nextStatus === 'pending') {
    return {
      valid: false,
      error: 'Claims cannot be reverted back to pending.',
    };
  }

  if (nextStatus === 'approved') {
    if (!verification.cluesVerified) {
      return {
        valid: false,
        error:
          'Confirm that the claimant’s private verification answer matches the found item record before approving.',
      };
    }
    return { valid: true };
  }

  if (nextStatus === 'handed_over') {
    if (!verification.cluesVerified) {
      return {
        valid: false,
        error:
          'Confirm private identifying clues match the found item before completing handover.',
      };
    }
    if (!verification.studentIdChecked) {
      return {
        valid: false,
        error:
          'Confirm that you physically inspected the claimant’s Student or Staff ID at the campus desk.',
      };
    }
    const cleanId = verification.verifiedStudentId.trim();
    if (
      cleanId.length < FIELD_LIMITS.studentId.min ||
      cleanId.length > FIELD_LIMITS.studentId.max ||
      !FIELD_LIMITS.studentId.pattern.test(cleanId)
    ) {
      return {
        valid: false,
        error:
          'Enter a valid verified Student / Staff ID (2–32 letters, numbers, hyphens, or underscores) to complete handover.',
      };
    }
    return { valid: true };
  }

  if (nextStatus === 'rejected') {
    const cleanReason = (verification.adminNotes || '').trim();
    if (cleanReason.length < 5) {
      return {
        valid: false,
        error:
          'Provide a brief reason (at least 5 characters) explaining why ownership verification was declined.',
      };
    }
    return { valid: true };
  }

  return { valid: false, error: 'Unsupported claim status transition.' };
}

/**
 * Produces a sanitized, length-clamped (<= 500 chars) audit log string
 * stored in Firestore `claims/{id}.adminNotes`.
 */
export function buildHandoverAuditNote(params: {
  adminEmail: string;
  verifiedStudentId?: string;
  note?: string;
  nextStatus: ClaimStatus;
  timestampIso?: string;
}): string {
  const datePart = (params.timestampIso || new Date().toISOString()).slice(0, 16).replace('T', ' ');
  const cleanAdmin = params.adminEmail.trim().slice(0, 100) || 'campus-admin';
  const cleanNote = (params.note || '').replace(/\s+/g, ' ').trim();
  const cleanStudentId = (params.verifiedStudentId || '').trim().slice(0, 32);

  let formatted = '';
  if (params.nextStatus === 'handed_over') {
    const fallback = 'Ownership authenticated and physical item handed over at campus desk.';
    formatted = `[HANDOVER COMPLETED | ID: ${cleanStudentId} | Verified by: ${cleanAdmin} | ${datePart}Z] ${
      cleanNote || fallback
    }`;
  } else if (params.nextStatus === 'approved') {
    const fallback = 'Private identifying clues matched. Approved for campus desk ID pickup.';
    formatted = `[OWNERSHIP VERIFIED | By: ${cleanAdmin} | ${datePart}Z] ${cleanNote || fallback}`;
  } else if (params.nextStatus === 'rejected') {
    formatted = `[VERIFICATION DECLINED | By: ${cleanAdmin} | ${datePart}Z] ${
      cleanNote || 'Private verification details did not match.'
    }`;
  } else {
    formatted = cleanNote;
  }

  return formatted.slice(0, 500);
}

/**
 * Validates UID and email inputs before writing to /admins/{uid}.
 */
export function validateAdminGrantInput(
  uid: string,
  email: string
): { valid: boolean; error?: string; cleanUid?: string; cleanEmail?: string } {
  const cleanUid = uid.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanUid)) {
    return {
      valid: false,
      error: 'Enter a valid Firebase User UID (4–128 alphanumeric, hyphen, or underscore characters).',
    };
  }

  if (
    cleanEmail.length < 3 ||
    cleanEmail.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  ) {
    return {
      valid: false,
      error: 'Enter a valid campus administrator email address.',
    };
  }

  return { valid: true, cleanUid, cleanEmail };
}

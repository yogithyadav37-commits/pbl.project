import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHandoverAuditNote,
  canAccessClaim,
  canAccessNotification,
  evaluateAdminAccess,
  validateAdminGrantInput,
  validateClaimTransition,
} from './adminSecurity.ts';

describe('ReClaim Admin Access & Ownership Handover Security', () => {
  const BOOTSTRAP = 'yogithyadav37@gmail.com';

  it('blocks unauthenticated, unverified, and non-admin users from the Admin Console', () => {
    const loading = evaluateAdminAccess({
      isAuthReady: false,
      adminCheckPending: false,
      userEmail: BOOTSTRAP,
      emailVerified: true,
      hasAdminRecord: true,
      bootstrappedAdminEmail: BOOTSTRAP,
    });
    assert.equal(loading.allowed, false);
    assert.equal(loading.status, 'loading');

    const unauth = evaluateAdminAccess({
      isAuthReady: true,
      adminCheckPending: false,
      userEmail: null,
      emailVerified: false,
      hasAdminRecord: false,
      bootstrappedAdminEmail: BOOTSTRAP,
    });
    assert.equal(unauth.allowed, false);
    assert.equal(unauth.status, 'unauthenticated');

    const unverified = evaluateAdminAccess({
      isAuthReady: true,
      adminCheckPending: false,
      userEmail: BOOTSTRAP,
      emailVerified: false,
      hasAdminRecord: true,
      bootstrappedAdminEmail: BOOTSTRAP,
    });
    assert.equal(unverified.allowed, false);
    assert.equal(unverified.status, 'email_unverified');

    const student = evaluateAdminAccess({
      isAuthReady: true,
      adminCheckPending: false,
      userEmail: 'student@campus.edu',
      emailVerified: true,
      hasAdminRecord: false,
      bootstrappedAdminEmail: BOOTSTRAP,
    });
    assert.equal(student.allowed, false);
    assert.equal(student.status, 'forbidden');
  });

  it('authorizes bootstrapped admin (case-insensitive) and registered Firestore /admins/{uid} admins', () => {
    const primary = evaluateAdminAccess({
      isAuthReady: true,
      adminCheckPending: false,
      userEmail: 'YogithYadav37@Gmail.com',
      emailVerified: true,
      hasAdminRecord: false,
      bootstrappedAdminEmail: BOOTSTRAP,
    });
    assert.equal(primary.allowed, true);
    assert.equal(primary.status, 'authorized');

    const delegated = evaluateAdminAccess({
      isAuthReady: true,
      adminCheckPending: false,
      userEmail: 'security.desk@campus.edu',
      emailVerified: true,
      hasAdminRecord: true,
      bootstrappedAdminEmail: BOOTSTRAP,
    });
    assert.equal(delegated.allowed, true);
    assert.equal(delegated.status, 'authorized');
  });

  it('enforces strict claim and notification visibility isolation', () => {
    const claim = { claimantId: 'student-uid-123' };
    assert.equal(canAccessClaim(claim, { uid: null, isAdmin: false }), false);
    assert.equal(canAccessClaim(claim, { uid: 'other-student', isAdmin: false }), false);
    assert.equal(canAccessClaim(claim, { uid: 'student-uid-123', isAdmin: false }), true);
    assert.equal(canAccessClaim(claim, { uid: 'admin-uid', isAdmin: true }), true);

    const notif = { userId: 'student-uid-123' };
    assert.equal(canAccessNotification(notif, { uid: null, isAdmin: false }), false);
    assert.equal(canAccessNotification(notif, { uid: 'other-student', isAdmin: false }), false);
    assert.equal(canAccessNotification(notif, { uid: 'student-uid-123', isAdmin: false }), true);
  });

  it('enforces ownership clue verification, physical Student ID check, and immutable completed handovers', () => {
    // Cannot approve without checking private clues
    const approveNoClues = validateClaimTransition('pending', 'approved', {
      cluesVerified: false,
      studentIdChecked: false,
      verifiedStudentId: '',
    });
    assert.equal(approveNoClues.valid, false);

    // Valid approval with clues checked
    const approveOk = validateClaimTransition('pending', 'approved', {
      cluesVerified: true,
      studentIdChecked: false,
      verifiedStudentId: '',
    });
    assert.equal(approveOk.valid, true);

    // Cannot complete handover without physical ID check + valid Student ID
    const handoverMissingId = validateClaimTransition('approved', 'handed_over', {
      cluesVerified: true,
      studentIdChecked: true,
      verifiedStudentId: '!',
    });
    assert.equal(handoverMissingId.valid, false);

    // Valid handover completion
    const handoverOk = validateClaimTransition('approved', 'handed_over', {
      cluesVerified: true,
      studentIdChecked: true,
      verifiedStudentId: 'CS2026-042',
    });
    assert.equal(handoverOk.valid, true);

    // Completed handovers are permanently locked
    const modifyHandedOver = validateClaimTransition('handed_over', 'rejected', {
      cluesVerified: true,
      studentIdChecked: true,
      verifiedStudentId: 'CS2026-042',
      adminNotes: 'Attempting to revert handover',
    });
    assert.equal(modifyHandedOver.valid, false);

    // Rejected claims require a reason >= 5 chars and cannot be handed over later
    const rejectShort = validateClaimTransition('pending', 'rejected', {
      cluesVerified: false,
      studentIdChecked: false,
      verifiedStudentId: '',
      adminNotes: 'no',
    });
    assert.equal(rejectShort.valid, false);

    const reviveRejected = validateClaimTransition('rejected', 'handed_over', {
      cluesVerified: true,
      studentIdChecked: true,
      verifiedStudentId: 'CS2026-042',
    });
    assert.equal(reviveRejected.valid, false);
  });

  it('builds length-clamped handover audit notes and validates admin grant inputs', () => {
    const longNote = 'x'.repeat(700);
    const audit = buildHandoverAuditNote({
      adminEmail: BOOTSTRAP,
      verifiedStudentId: 'CS2026-042',
      note: longNote,
      nextStatus: 'handed_over',
      timestampIso: '2026-03-01T14:30:00.000Z',
    });
    assert.ok(audit.includes('HANDOVER COMPLETED'));
    assert.ok(audit.includes('CS2026-042'));
    assert.ok(audit.length <= 500);

    assert.equal(validateAdminGrantInput('bad', 'not-an-email').valid, false);
    const okGrant = validateAdminGrantInput('uid_staff_102', 'Desk.Officer@Campus.EDU');
    assert.equal(okGrant.valid, true);
    assert.equal(okGrant.cleanEmail, 'desk.officer@campus.edu');
  });
});

/**
 * Phase 0 Payload-First Security Test Specification
 * Documents the Dirty Dozen security assertions verified against firestore.rules.
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  { name: 'Privilege Escalation on /users create (role: admin)', expected: 'PERMISSION_DENIED' },
  { name: 'Role Mutation on /users update', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII Read on /users/{other}/private/info', expected: 'PERMISSION_DENIED' },
  { name: 'Ghost Field Shadow Write (hasOnly check)', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified Admin Email Spoof (email_verified: false)', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized / Malformed Document ID Poisoning', expected: 'PERMISSION_DENIED' },
  { name: 'Orphaned Attempt referencing nonexistent testId', expected: 'PERMISSION_DENIED' },
  { name: 'Attempt Score Tampering by student update', expected: 'PERMISSION_DENIED' },
  { name: 'Unfiltered List Query on /attempts', expected: 'PERMISSION_DENIED' },
  { name: 'Student Read/List on Admin-only /loginLogs', expected: 'PERMISSION_DENIED' },
  { name: 'Public Read on unpublished/draft question', expected: 'PERMISSION_DENIED' },
  { name: 'Client Timestamp Spoofing (non-request.time)', expected: 'PERMISSION_DENIED' }
] as const;

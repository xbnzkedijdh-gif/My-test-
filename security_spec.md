# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Document IDs**: Every document ID (`userId`, `questionId`, `testId`, `attemptId`, `bookmarkId`, `linkId`, `notifId`, `categoryId`, `entryId`, `logId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars.
2. **Role Integrity**: No client user may create or update a `users/{userId}` document with `role: 'admin'` unless verified as the bootstrapped Admin (`ayushkumartanti4@gmail.com` with `email_verified == true`) or registered in `/admins/{uid}`.
3. **PII Isolation**: Contact PII (`email`, `phone`, `schoolName`) lives exclusively inside `/users/{userId}/private/{docId}` (enforced via Master Gate `exists(/databases/.../users/$(userId))`) and is readable/writable only by `isOwner(userId)` or `isAdmin()`.
4. **Attempt & Bookmark Ownership**: Students can only create attempts, bookmarks, leaderboard entries, and login logs with `studentId == request.auth.uid`, and can only read/list their own `attempts` and `bookmarks`.
5. **Relational Integrity**: Creating an `attempt` verifies `exists(/databases/.../tests/$(incoming().testId))`. Creating a `bookmark` verifies `exists(/databases/.../questions/$(incoming().questionId))`.
6. **Terminal State & Immutability**: `attempts` cannot be modified or deleted by students once created; `studentId` and `createdAt` are immutable across updates.
7. **Temporal Integrity**: All `createdAt`, `updatedAt`, `completedAt`, and `loggedInAt` timestamps on Firestore writes must equal `request.time`.
8. **Size & Type Bounding**: Every string, array (`options` == 4, `questionIds` <= 200, `answers` <= 200), and numeric field (e.g. `classNum` 9..12) is bounded and checked inside `isValid[Entity]()`.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Privilege Escalation**: Student registers `/users/{uid}` with `role: "admin"` -> Denied.
2. **Role Mutation on Update**: Student updates `/users/{uid}` changing `role` from `"student"` to `"admin"` -> Denied.
3. **PII Scraping**: Signed-in student reads another student's `/users/{otherUid}/private/info` -> Denied.
4. **Ghost Field Shadow Write**: Signed-in user creates `/users/{uid}` with extra field `isSuperAdmin: true` -> Denied by `hasOnly`.
5. **Email Spoofing**: Token with `email: "ayushkumartanti4@gmail.com"` and `email_verified: false` tries to create a question -> Denied.
6. **ID Poisoning**: User tries to write `/bookmarks/${'a'.repeat(500)}` -> Denied by `isValidId`.
7. **Orphaned Attempt**: Student creates `/attempts/att_1` referencing nonexistent `testId: "fake_test"` -> Denied by `exists()`.
8. **Attempt Tampering**: Student tries to update `/attempts/att_1` to raise `obtainedMarks` -> Denied.
9. **Unauthorized List Query**: Student runs `list` on `/attempts` without `where('studentId', '==', uid)` -> Denied by `allow list`.
10. **Login Log Scraping**: Student tries to read `/loginLogs` -> Denied (Admin-only).
11. **Draft Question Leak**: Unauthenticated user tries to read unpublished question (`status: "draft"`) -> Denied.
12. **Client Timestamp Forgery**: User submits `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Denied.

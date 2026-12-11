# Security Specification — VisuBioGeo CV Cloud Sync

## 1. Data Invariants

1. **Strict Per-User Isolation (Zero Cross-User Access)**: Every document in `/users/{userId}` and its subcollections (`leitner`, `exams`, `customSpecimens`) belongs strictly to `userId`. Only an authenticated user with `request.auth.uid == userId` and `request.auth.token.email_verified == true` may read or write.
2. **Master Gate Relational Integrity**: Every subcollection write (`leitner`, `exams`, `customSpecimens`) requires the parent `/users/{userId}` document to exist (via `existsAfter` on create to support atomic initial merge batches, and `exists` on update/delete).
3. **Zero PII Stored in Firestore**: User display name, photo, and email come strictly from Firebase Auth on the client and are never stored in Firestore documents.
4. **Strict Schema & Immutability**:
   - No shadow/ghost fields allowed on `create` (`keys().hasAll(...) && keys().hasOnly(...)`) or `update` (`affectedKeys().hasOnly(...)`).
   - `ownerId`, `id`/`specimenId`, and `createdAt` are immutable once created.
   - `createdAt` and `updatedAt` must equal server `request.time`.
   - `exams/{examId}` records are immutable after creation (`allow update: if false`).
5. **Bounded Payload & Path ID Hardening**:
   - All single-doc path IDs match `^[a-zA-Z0-9_\-]+$` with `size() <= 128`.
   - Bounded lists: `removedBaseIds.size() <= 500`, `discardedPhotos.size() <= 500`, `apuntesIds.size() <= 20`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Cross-User Read**: User B attempts `get` on `/users/userA/leitner/planta-01`.
2. **Cross-User List**: User B attempts `list` on `/users/userA/exams`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create` on `/users/{uid}`.
4. **Owner Spoofing**: User A attempts `create` on `/users/userA/leitner/planta-01` with `ownerId: "userB"`.
5. **Shadow / Ghost Field Injection**: User A sends `{ ownerId, theme: "dark", ..., isAdmin: true }` on `/users/userA`.
6. **Orphaned Subcollection Write**: User A writes `/users/userA/leitner/planta-01` without parent `/users/userA` existing.
7. **Immutable Field Tampering**: User A attempts `update` on `/users/userA` changing `ownerId` or `createdAt`.
8. **Client-Forged Timestamp**: User A sends `updatedAt: Timestamp.fromDate(new Date('2020-01-01'))` instead of `serverTimestamp()`.
9. **Terminal State Violation (Exam Tampering)**: User A attempts `update` on `/users/userA/exams/exam-1` to change `scoreOver10` from `4.5` to `10`.
10. **Path ID Poisoning**: User A attempts `create` on `/users/userA/leitner/bad$id..with..spaces`.
11. **Value Poisoning / Type Mismatch**: User A updates `/users/userA/leitner/planta-01` with `box: 99` or `box: "five"`.
12. **Denial-of-Wallet Oversized Array / String**: User A writes `discardedPhotos` with 501 items or `rasgosClave` exceeding 1000 characters.

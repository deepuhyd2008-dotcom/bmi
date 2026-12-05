# Security Specification: Metric BMI Cloud Storage

## 1. Data Invariants

1. **Ownership Isolation**: Every document in `/bmiRecords/{recordId}` MUST carry an `ownerId` equal to `request.auth.uid` on creation, and `ownerId` is immutable thereafter.
2. **Email Verification Gate**: All reads (`get`, `list`) and writes (`create`, `update`, `delete`) require an authenticated user whose `request.auth.token.email_verified == true`.
3. **Zero Unauthenticated or Cross-User Reads**: `allow list` and `allow get` explicitly evaluate `existing().ownerId == request.auth.uid`. No blanket `isSignedIn()` reads exist.
4. **Strict Schema & Bounds**: Every string has an explicit `.size()` bound (`personName` 1..80, `notes` <= 240, `categoryId` / `categoryLabel` bounded + allowlisted), every numeric field enforces physiological bounds (`heightMeters` 0.50..2.75, `weightKg` 10..500, `bmi` 1..2000), and shadow fields are blocked via `hasOnly`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` MUST equal `request.time` on create; `createdAt` is immutable on update and `updatedAt` MUST equal `request.time`.
6. **Path Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) enforce `isValidId(recordId)` matching `^[a-zA-Z0-9_\-]+$` with length <= 128.

## 2. Dirty Dozen Adversarial Payloads

1. **Unauthenticated Create**: `request.auth == null` attempting `create /bmiRecords/rec1` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: `request.auth != null`, `email_verified: false` attempting `create /bmiRecords/rec1` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: `ownerId: "victim-uid"` when `request.auth.uid == "attacker-uid"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Valid fields plus `isAdmin: true` or `verified: true` -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **Cross-User Read (`get`)**: User A attempting `get /bmiRecords/userB_rec1` -> `PERMISSION_DENIED`.
6. **Unfiltered Collection Scrape (`list`)**: User A attempting `list /bmiRecords` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Document ID `../../etc/passwd` or 500-character junk string -> `PERMISSION_DENIED` (`isValidId` rejection).
8. **Out-of-Bounds Height / Weight**: `heightMeters: -1.75` or `heightMeters: 500` or `weightKg: 0` -> `PERMISSION_DENIED`.
9. **Type Confusion**: `heightMeters: "1.75"` (string instead of number) or `personName: 12345` -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet Oversized String**: `notes` of 2,000 characters or `personName` of 500 characters -> `PERMISSION_DENIED`.
11. **Client-Forged Timestamp / Immutable Tampering**: Update changing `createdAt` or `ownerId`, or setting `updatedAt` to a past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Cross-User Delete**: User A attempting `delete /bmiRecords/userB_rec1` -> `PERMISSION_DENIED`.

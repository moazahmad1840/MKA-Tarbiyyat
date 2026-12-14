# Security Specification — MKA Rotherham Tarbiyyat Platform

## 1. Data Invariants
1. Document IDs across all collections must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
2. Public leaderboard profiles (`users/{userId}`) never contain `passwordHash`, `email`, or `phone`; PII and password hashes are isolated in `user_accounts/{accountId}`.
3. Activity logs (`activity_logs/{logId}`) must reference an existing `users/{userId}` document, carry valid category/date/monthKey formats, and enforce numeric point/quantity bounds (`quantity` 1..5, `unitPoints` 1..30, `totalPoints` 1..30).
4. Discretionary awards (`discretionary_awards/{awardId}`) must reference an existing `users/{userId}`, valid `awardType`, and bounded `points` (`0`, `20`, or `100`).
5. Audit logs (`audit_logs/{auditId}`) are append-only (no client updates or deletes).
6. User accounts cannot be deleted from client code; new `users/{userId}` Khadim registrations must enter in `PENDING` status (`status == 'PENDING' && role == 'KHADIM'`), except the single bootstrapped Qaid profile (`usr_qaid_01`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Shadow Field Injection on Registration**: Creating `users/usr_x` with extra field `isAdmin: true` -> **REJECTED** (`hasOnly` check).
2. **Self-Approved Khadim Bypass**: Creating `users/usr_x` with `role: 'KHADIM', status: 'APPROVED'` -> **REJECTED** (must start `PENDING`).
3. **Self-Escalation to QAID**: Creating `users/usr_x` with `role: 'QAID'` (non-bootstrapped ID) -> **REJECTED**.
4. **Role Escalation Update**: Updating `users/usr_x` to change `role` from `KHADIM` to `QAID` -> **REJECTED** (`affectedKeys().hasOnly(['status', 'approvedBy', 'approvedAt', 'rejectionNote'])`).
5. **Poisoned Document ID**: Writing `users/../../../../etc` or 200-char ID -> **REJECTED** (`isValidId`).
6. **Orphaned Activity Log**: Creating `activity_logs/act_1` with non-existent `userId` -> **REJECTED** (`exists(/databases/.../users/...)`).
7. **Inflated Points Payload**: Creating `activity_logs/act_2` with `totalPoints: 9999` or `quantity: 100` -> **REJECTED** (numeric bounds).
8. **Invalid Category Enum**: Creating `activity_logs/act_3` with `category: 'HACK'` -> **REJECTED**.
9. **Owner Spoofing on Activity Update**: Updating `activity_logs/act_4` to reassign `userId` or `createdAt` -> **REJECTED** (immutable fields).
10. **Arbitrary Discretionary Points**: Creating `discretionary_awards/awd_1` with `points: 5000` -> **REJECTED** (`points in [0, 20, 100]`).
11. **Audit Log Tampering**: Updating or deleting `audit_logs/aud_1` -> **REJECTED** (`allow update, delete: if false`).
12. **Blanket Delete on Users**: Deleting `users/usr_qaid_01` -> **REJECTED** (`allow delete: if false`).

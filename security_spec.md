# Sprout Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `SmeBusiness` (`/businesses/{businessId}`), its subcollections (`transactions`, `actionItems`, `documents`, `chatMessages`), and `SharedReadinessPack` (`/sharedPacks/{packId}`) belong to a single authenticated user identified by `ownerId == request.auth.uid`.
2. **Signed-Out & PII Isolation**: Unauthenticated visitors (`request.auth == null`) cannot access `/businesses/{businessId}` or any subcollection, and cannot `list` `/sharedPacks`. Signed-out `get` on `/sharedPacks/{packId}` is permitted ONLY when `isActive == true` and the document contains zero personal PII (no email, phone, or raw chat logs).
3. **Cross-User Isolation**: User B cannot `get`, `list`, `create`, `update`, or `delete` User A's businesses, transactions, action items, documents, chat messages, or shared packs.
4. **Master Gate Integrity**: All subcollection operations under `/businesses/{businessId}/...` verify both `ownerId == request.auth.uid` and that the parent `/businesses/{businessId}` exists and is owned by `request.auth.uid`.
5. **Immutable Identity & Timestamps**: `ownerId`, `businessId`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
6. **Strict Schema, Array & Bounds Guarding**: Unknown shadow fields are rejected via `hasOnly`. Strings have explicit min/max sizes, `amountNgn` is positive and bounded (`> 0 && <= 1000000000`), `score` is `0..100`, `citations` is bounded (`size() <= 5`) with first-element type validation when non-empty, and all document IDs match `^[a-zA-Z0-9_\-]+$` up to 128 chars.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Business List Scrape**: Signed-out `getDocs('/businesses')` -> `PERMISSION_DENIED`.
2. **Unauthenticated Shared Pack Scrape**: Signed-out `getDocs('/sharedPacks')` -> `PERMISSION_DENIED`.
3. **Revoked Shared Pack Read**: Signed-out `getDoc('/sharedPacks/revokedPack')` where `isActive == false` -> `PERMISSION_DENIED`.
4. **Cross-User Business Read**: User B calls `getDoc('/businesses/bizA')` owned by User A -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Business Create**: User B creates `/businesses/bizFake` with `ownerId: uidA` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection on Transaction**: User A creates transaction with extra `creditOverride: 100` -> `PERMISSION_DENIED`.
7. **Negative / Zero Transaction Amount**: User A creates transaction with `amountNgn: -5000` -> `PERMISSION_DENIED`.
8. **Orphan Transaction Create**: User A creates `/businesses/nonexistentBiz/transactions/tx1` -> `PERMISSION_DENIED`.
9. **Cross-User Subcollection Inject**: User B creates `/businesses/bizA/actionItems/act1` with `ownerId: uidB` -> `PERMISSION_DENIED`.
10. **Mismatched `businessId` Field**: User A creates `/businesses/bizA/documents/doc1` with `businessId: 'bizOther'` -> `PERMISSION_DENIED`.
11. **Unbounded Array Poisoning on Chat**: User A creates chat message with 6 citations or non-string citation `[123]` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamp / Score**: User A creates `/sharedPacks/pack1` with `score: 150` or backdated `createdAt` -> `PERMISSION_DENIED`.

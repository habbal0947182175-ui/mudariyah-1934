# Security Specification — الفوج الأول (المضرية) في حمص

## 1. Data Invariants
1. All public collections (`posts`, `activities`, `gallery`, `milestones`) expose **only** documents with `status == 'published'` to unauthenticated visitors and non-admin signed-in users.
2. Draft documents (`status == 'draft'`) are readable and listable **only** by verified authorized admins (`isAdmin()`).
3. All write operations (`create`, `update`, `delete`) across `siteSettings`, `posts`, `activities`, `gallery`, and `milestones` require `isAdmin()`, which checks `request.auth != null && request.auth.token.email_verified == true` AND either matching the bootstrapped owner email `habbal0947182175@gmail.com` or existing in `/admins/$(request.auth.uid)`.
4. Only the verified primary owner (`isPrimaryAdmin()`) may create, update, delete, or list `/admins/{adminUid}`. An individual signed-in user may only `get` their own `/admins/$(request.auth.uid)` document to determine UI access.
5. `authorId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
6. Every URL field (`logoUrl`, `imageUrl`, `facebookUrl`, `instagramUrl`, `whatsappUrl`, `youtubeUrl`) must be empty (where allowed) or match `^https?://.+` to block `javascript:` and `data:` injection.
7. Every document ID path variable is validated by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
8. No extra/shadow fields are allowed on `create` (`hasAll` + `hasOnly`) or `update` (`affectedKeys().hasOnly(...)`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated post creation**: `{ title: "Fake", content: "Spam", status: "published", ... }` → `PERMISSION_DENIED`
2. **Non-admin signed-in user post creation**: Signed in as `attacker@example.com` creating `/posts/p1` → `PERMISSION_DENIED`
3. **Unverified primary email spoofing**: `email: "habbal0947182175@gmail.com"`, `email_verified: false` updating `/siteSettings/main` → `PERMISSION_DENIED`
4. **Public draft listing**: Visitor querying `/posts` without `where('status', '==', 'published')` → `PERMISSION_DENIED`
5. **Public draft direct get**: Visitor reading `/posts/draft1` where `status == 'draft'` → `PERMISSION_DENIED`
6. **Shadow field injection on create**: Admin creating `/posts/p2` with extra field `isFeatured: true` → `PERMISSION_DENIED`
7. **Author spoofing on create**: Admin creating `/posts/p3` with `authorId: "someone-else"` → `PERMISSION_DENIED`
8. **Timestamp forgery on create**: Admin creating `/activities/a1` with client `createdAt` not equal to `request.time` → `PERMISSION_DENIED`
9. **Immutable author overwrite on update**: Admin updating `/posts/p1` changing `authorId` or `createdAt` → `PERMISSION_DENIED`
10. **XSS JavaScript URI injection**: Admin saving `/gallery/g1` with `imageUrl: "javascript:alert(1)"` → `PERMISSION_DENIED`
11. **Self-promotion to admin**: Non-admin creating `/admins/<ownUid>` → `PERMISSION_DENIED`
12. **Oversized ID poisoning / string flood**: Admin writing `/posts/` with a 200-char ID or 20,000-char `content` → `PERMISSION_DENIED`

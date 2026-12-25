# Security Specification — Cuota

## 1. Data Invariants
1. Every document under `/users/{userId}/subscriptions/{subscriptionId}` belongs exclusively to `userId` (`ownerId == userId == request.auth.uid`).
2. Every document under `/users/{userId}/preferences/{prefId}` belongs exclusively to `userId` (`ownerId == userId == request.auth.uid`) and only allows document ID `general`.
3. `ownerId` and `createdAt` are immutable after creation.
4. All writes require verified authentication (`request.auth != null && request.auth.token.email_verified == true`) and strict server timestamps (`request.time`).
5. Private collections (`/users/{userId}/*`) contain no PII. Shared collaboration documents (`/sharedSubscriptions/{id}` and `/sharedCalendars/{id}`) store bounded lowercase collaborator email lists strictly readable only by the owner and listed verified Google accounts.
6. `paidMonths` is strictly bounded to at most 60 entries (`<= 5 years`). `sharedWithEmails` is bounded to 15 emails and `memberEmails` to 20 emails.
7. All string fields enforce explicit `.size()` limits; all numbers enforce range bounds; all IDs match `^[a-zA-Z0-9_\-]+$`.
8. Collaborators on `/sharedSubscriptions/{id}` may ONLY toggle `paidMonths` + `updatedAt`; they cannot change prices, names, ownership, or member lists, nor delete the document.
9. `/users/{userId}/paymentMethods/{methodId}` stores strictly non-sensitive display references only (`alias`, `institution`, `type`, `network`, optional `last4` strictly matching `^(\d{4})?$`). Full card numbers, CVVs, expiry dates, and bank credentials are forbidden and never shared with collaborators.

10. `/partnerOffers/{offerId}` is publicly readable only when `active == true` (admin can read inactive offers) and writable strictly by the verified app administrator (`etjeb1@gmail.com`). Every `destinationUrl` must strictly start with `https://`.
11. `/partnerClicks/{clickId}` is strictly zero-PII (`offerId`, `kind`, `placement`, `createdAt`), append-only for verified users, and readable exclusively by the verified app administrator.
12. `/customBrands/{brandKey}` is publicly readable only when `active == true` (admin can read inactive/dismissed entries) and writable strictly by the verified app administrator (`etjeb1@gmail.com`). Every non-empty `logoUrl` must strictly start with `https://`.
13. `/subscriptionEvents/{eventId}` is strictly zero-PII (`brandKey`, `brandName`, `domain`, `category`, `billingCycle`, `currency`, `priceMonthly`, `isUnknownBrand`, `createdAt`), append-only for verified users, and readable exclusively by the verified app administrator.

## 2. The Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1/subscriptions/sub1`, `/users/u1/paymentMethods/pm1`, `/sharedSubscriptions/s1`, `/sharedCalendars/c1`, or `/partnerClicks/c1`.
2. Authenticated user `u2` attempting `get` or `list` on `/users/u1/subscriptions`, `/users/u1/paymentMethods`, or `/partnerClicks`.
3. Create subscription with `ownerId: "u2"` inside `/users/u1/subscriptions/sub1`.
4. Shadow field injection (`isAdmin: true`, `cvv: "123"`, `cardNumber: "4111..."`, `userEmail: "a@b.com"`) on any document create.
5. Unverified email token (`email_verified: false`) writing or reading shared documents or writing `/partnerClicks`.
6. Oversized `name` (61+ chars), `notes` (301+ chars), or `description` (201+ chars).
7. Poisoned document ID containing spaces/symbols or length > 128.
8. Negative `price` (`-5.00`) or astronomical `price` (`9999999`).
9. Invalid `billingDay` (`0` or `32`) or `billingMonth` (`0` or `13`).
10. Unbounded `paidMonths` (61+), `sharedWithEmails` (16+), or `memberEmails` (21+) arrays.
11. Client-spoofed `createdAt` / `updatedAt` timestamp not equal to `request.time`.
12. Collaborator attempting to mutate `price`, `sharedWithEmails`, `ownerId`, or `ownerEmail`, or delete a shared subscription.
13. Non-listed authenticated user attempting to read a `/sharedSubscriptions/{id}` or `/sharedCalendars/{id}` document.
14. Creator spoofing `ownerEmail` different from `request.auth.token.email.lower()`.
15. Saving `last4` with > 4 digits or non-numeric characters on `/users/u1/paymentMethods/pm1`.
16. Non-admin authenticated user attempting to create, update, or delete `/partnerOffers/eco-winit` or inject `javascript:alert(1)` into `destinationUrl`.
17. Authenticated user attempting to update or delete an existing `/partnerClicks/{id}` event or read another user's clicks.
18. Non-admin user attempting to write `/customBrands/acme` or admin attempting to store a `javascript:` / `data:` URL in `logoUrl`.
19. Non-admin user attempting to read/list `/subscriptionEvents` or injecting PII fields (`email`, `uid`) or modifying/deleting an existing event.

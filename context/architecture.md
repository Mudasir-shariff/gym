# Architecture

## Stack
- **Framework**: Next.js 14+ (App Router), TypeScript throughout — no `.js` files.
- **Database**: PostgreSQL (Neon or Supabase Postgres), accessed only through **Prisma ORM**.
- **Auth**: NextAuth.js — phone number + OTP for Members, phone/email + OTP or password for
  Owner/Staff. Session carries `role` (`MEMBER` | `OWNER` | `STAFF`).
- **Payments**: No payment gateway. Renewal/add-on payments are collected directly on the owner's
  own UPI ID (VPA) via a generated UPI deep-link/QR; the member self-reports the transaction
  reference and the Owner/Staff manually confirms it before anything is marked paid. See
  `specs/07_renewal_and_payments.md` for the full reasoning — this is a deliberate choice for a
  small, per-gym deployment, not a placeholder to "upgrade" to a gateway later.
- **Messaging**: Meta WhatsApp Cloud API for renewal reminders, no-show care messages, payment
  receipts, streak nudges. (Reuse the sender/queue pattern already proven in the WhatsApp mass
  campaign system — rate-limited, queued, idempotent sends.)
- **Scheduled jobs**: Vercel Cron Jobs hitting internal `/api/cron/*` route handlers. No
  client-triggered or "run on page load" automations, ever.
- **Styling**: Tailwind CSS + shadcn/ui components.
- **Deployment**: Vercel.
- **QR**: Signed, time-bound tokens (not static images) rendered as QR on an owner/front-desk
  "gate display" screen; member app scans via browser camera (`BarcodeDetector` API with a
  polyfill/library fallback for unsupported browsers).

## Hard rules the codebase must never break

1. **Payment state is never set client-side, and never by the member's own action.** A payment is
   only ever marked `PAID` by an explicit Owner/Staff "confirm" action in the verify queue, after
   they've independently checked their own UPI app/bank SMS. The member submitting a transaction
   reference only moves a payment to `PENDING_VERIFICATION` — it does not extend anything by
   itself.
2. **Confirming a payment is idempotent.** Confirming an already-`PAID` payment (e.g. a double-tap)
   is a no-op — a membership/add-on can only be extended/activated **exactly once** per payment.
3. **All scheduled automations (no-show scan, renewal reminders, daily summary, data-quality
   alerts) run through Vercel Cron → `/api/cron/*` route, protected by a shared secret header.**
   Never trigger these from a page load, a client button, or inline in a request handler for an
   unrelated action.
4. **QR codes are session-bound and rotate on a timer** (default: every 20–30 seconds). A
   screenshot of the gate QR must stop working shortly after capture. Duplicate scans of the same
   member within a configurable window (default 2 minutes) are rejected, not silently ignored —
   show the member/staff a clear "already checked in" state.
5. **Never hard-delete**: Member, Attendance corrections, Payments, FollowUps, AuditLogs, or
   Membership history rows. "Removing" a member is a status change (`CANCELLED`/`BLOCKED`), not a
   deletion. Corrections are new rows referencing what they correct, not overwrites. This is both a
   trust requirement (blueprint) and a data-integrity requirement (KPIs read from history).
6. **Role checks happen server-side on every route/server action**, never only hidden via UI. A
   Member session must never be able to read or mutate another member's data, red-list entries, or
   payment records.
7. **No membership/add-on status ever changes without a corresponding `AuditLogs` row** noting the
   actor (system/staff/webhook), before/after values, and timestamp.
8. **Paused, frozen, expired, and cancelled memberships are excluded from red-list and streak
   calculations.** This exclusion lives in one shared query/helper — never duplicated ad hoc in
   multiple places, so the rule can't drift.
9. **Marketing consent and transactional/service messaging are separate flags** on `Members`.
   Opting out of marketing must never suppress a payment receipt or a failed-payment alert; opting
   out of service messages must be honored immediately across all templates.
10. **Money is stored as integer paise (smallest unit), never floats.** Format to ₹ only at the
    display layer.
11. **Manual/offline owner actions (cash payments, mid-cycle plan changes, add-on grants, member
    removal) call the exact same core functions as the UPI-confirm flow** — Spec 07's confirm
    action and Spec 11's "record offline payment" button both call one `recordPayment()`/
    `extendMembership()` in `lib/membership.ts` and `lib/payments.ts`. Never fork a parallel
    "manual" version of extend/activate logic — the only difference is the trigger, plus a
    mandatory actor + reason on the audit log for the manual path.

## Folder structure (high level)
```
app/
  (member)/            # member-facing routes, protected by role=MEMBER
  (owner)/              # owner dashboard + management, protected by role=OWNER
  (staff)/              # front-desk assisted flows, protected by role=STAFF
  api/
    cron/                # Vercel Cron targets only
    ...
lib/
  db.ts                 # Prisma client singleton
  auth.ts                # NextAuth config
  whatsapp.ts            # WhatsApp Cloud API sender
  upi.ts                  # builds UPI deep-link/QR from Settings.ownerUpiId (Spec 07)
  redlist.ts              # shared no-show/exclusion logic (rule #8 lives here)
  membership.ts            # extendMembership(), changeMembershipPlan() — shared by Spec 07's confirm action AND manual back-office (Spec 11)
  payments.ts              # recordPayment() — shared by Spec 07's confirm action AND offline/manual recording (Spec 11)
prisma/
  schema.prisma
  seed.ts
components/
  ui/                    # shadcn primitives
  ...
context/                 # this folder — do not delete, keep updated
specs/                   # numbered feature specs — build one at a time
```

## Why these choices (so a future agent doesn't "helpfully" swap them)
- **Prisma + Postgres** over a NoSQL store: the data is deeply relational (members ↔ memberships
  ↔ payments ↔ follow-ups) and the blueprint's KPIs need real joins/aggregates.
- **Vercel Cron over inline setInterval/setTimeout**: serverless functions don't keep long-running
  processes alive; automations must be triggered externally.
- **WhatsApp Cloud API over generic SMS**: this matches the existing messaging infra pattern
  already built and is the channel Indian gym members actually respond to.
- **UPI-manual over a payment gateway**: this is being built per-gym for a small number of gyms,
  not a multi-tenant SaaS — gateway KYC, fees, and webhook infrastructure are cost and complexity
  the deployment doesn't need. The honest trade-off (payment confirmation is a human step, not
  cryptographic) is treated as a first-class part of the design (the verify queue, the daily
  dashboard card) rather than hidden or apologized for.
- **Next.js App Router over Astro**: this app needs persistent server-side logic, auth, webhooks,
  and role-gated routes — not a mostly-static micro-tool.
# Spec 01 — Project Foundation & Data Model

## Goal
Stand up the Next.js project and the complete Prisma schema for every table the app needs, plus a
seed script with realistic sample data. Nothing user-facing yet beyond a bare health-check page —
this spec is the foundation everything else builds on.

## Design decisions
- Reference `context/architecture.md` for the folder structure and hard rules (esp. money as
  integer paise, enums, no hard deletes, audit log requirement).
- Reference `context/ui-context.md` only to install the base theme tokens (Tailwind config +
  shadcn/ui init) — no real screens yet.

## Implementation steps
1. `npx create-next-app@latest` with TypeScript, App Router, Tailwind.
2. Init shadcn/ui; wire the color tokens from `ui-context.md` into `tailwind.config.ts` / globals.
3. Install and configure Prisma with Postgres (`DATABASE_URL` in `.env`).
4. Define the full schema in `prisma/schema.prisma`:
   - **Settings** — gym profile, timezone, no-show threshold (default 10 days), streak rule config,
     renewal reminder windows (default 14/7/3/0/+3 days), assisted-check-in policy.
   - **Member** — name, phone (unique), photo url, join date, `status` enum
     (`ACTIVE|PAUSED|EXPIRED|CANCELLED|BLOCKED`), marketing consent bool, service-message consent
     bool, assigned trainer (nullable string for MVP, no Trainer table yet).
   - **Plan** — name, duration months, base price (paise), discount, benefits (text/json),
     `active` bool.
   - **Membership** — member FK, plan FK, start date, expiry date, `status` enum
     (`PENDING|ACTIVE|FROZEN|EXPIRED|CANCELLED`), freeze start/end (nullable), renewal source.
   - **Attendance** — member FK, check-in timestamp, source (`QR|ASSISTED`), qr session FK
     (nullable), correction reason (nullable), staff actor FK (nullable, for assisted).
   - **Streak** — member FK, rule type enum (`VISIT_STREAK|WEEKLY_GOAL|CALENDAR_STREAK`), target,
     current value, best value, last updated.
   - **NoShowCase** — member FK, threshold-crossed date, risk days, status enum
     (`OPEN|CONTACTED|FOLLOW_UP_DUE|RETURNED|CLOSED`), next action date.
   - **FollowUp** — case FK, channel, outcome enum (`WILL_RETURN|INJURED|TRAVELLING|TIMING_ISSUE|
     UNHAPPY|NO_RESPONSE|CANCELLED`), notes, staff actor FK, timestamp, next action date. Append-only.
   - **Payment** — member FK, order id, provider reference (unique, for idempotency), amount
     (paise), status enum (`CREATED|PENDING|PAID|FAILED|REFUNDED|REVERSED`), verified timestamp.
   - **RenewalOrder** — membership FK, selected plan FK, amount, discount, payment FK, status.
   - **AddOn** — type (`PT|DIET|SUPPLEMENT`), title, price, validity, capacity/stock, active bool.
   - **AddOnOrder** — member FK, add-on FK, trainer/product ref, quantity, amount, usage remaining,
     status enum (`PENDING|PAID|ACTIVE|COMPLETED|CANCELLED|REFUNDED`).
   - **Notification** — member FK, template key, channel, scheduled time, status enum
     (`SCHEDULED|SENT|DELIVERED|FAILED|CLICKED|CONVERTED|OPTED_OUT`).
   - **AuditLog** — actor (user id or "system"/"webhook"), action, record type, record id,
     before/after summary (json), timestamp.
   - **User** (auth) — phone/email, role enum (`MEMBER|OWNER|STAFF`), linked Member (nullable for
     staff/owner).
5. Run `prisma migrate dev` to create the initial migration.
6. Write `prisma/seed.ts` producing:
   - 1 gym profile (Settings row).
   - Plans: monthly, quarterly, half-yearly, yearly.
   - 30 members with realistic Indian names and phone numbers.
   - 1 owner user, 1 staff user (no trainer users yet — MVP).
   - Memberships distributed across statuses.
   - 6 members with last attendance 10–20 days ago (red-list candidates).
   - 5 memberships expiring within 7 days.
   - A handful of PT/diet/supplement AddOns with realistic pricing.
7. Add `npm run seed` script.

## Verification checklist
- [ ] `prisma migrate dev` runs clean with no manual SQL edits.
- [ ] `npm run seed` populates all counts described above — verify by querying, not by eyeballing.
- [ ] Every status field is a proper Prisma enum matching `architecture.md` exactly (no ad hoc
      strings).
- [ ] Relations are correct in Prisma Studio (Member → Membership → Payment chain browsable).
- [ ] Money fields are integers (paise) in the DB, e.g. ₹1,000 stored as `100000`.
- [ ] `.env.example` committed listing every required env var (without real secrets).

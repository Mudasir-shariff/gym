# Code Standards

## General
- TypeScript everywhere, `strict: true` in `tsconfig.json`. No `any` without a comment explaining why.
- Prefer **Server Components** by default; add `"use client"` only where interactivity is required
  (forms, camera scanning, live-updating widgets).
- Prefer **Server Actions** for mutations triggered from within the app UI. Use `api/` route
  handlers only for: webhooks, cron targets, and anything an external service needs to call.
- Validate every external input (form data, webhook payload, cron trigger) with **Zod** at the
  boundary. Never trust `req.body` directly.

## Naming
- Files: `kebab-case.tsx` / `kebab-case.ts`.
- Components: `PascalCase`.
- Server actions: verb-first, e.g. `createMember`, `markAttendance`, `resolveNoShowCase`.
- Prisma models: `PascalCase` singular (e.g. `Member`, `Membership`, `NoShowCase`).
- Enums: `SCREAMING_SNAKE_CASE` values (e.g. `MembershipStatus.ACTIVE`).
- Route groups mirror role: `app/(member)/...`, `app/(owner)/...`, `app/(staff)/...`.

## Error handling
- Server actions/route handlers return a discriminated result, never throw raw errors to the
  client: `{ ok: true, data } | { ok: false, error: string }`.
- Payment and webhook code paths log every state transition (who/what/when) to `AuditLogs` — this
  is not optional, treat it as part of "done" for any spec touching money or status.
- User-facing error copy stays in plain English/Hinglish, matching the tone in the blueprint's
  message templates — no raw stack traces or provider error codes shown to members.

## Database
- Every schema change goes through a Prisma migration (`prisma migrate dev`), never a manual SQL
  edit against the dev/prod database.
- Status fields are Prisma `enum`s, matching the exact values listed in `architecture.md` — don't
  invent new statuses mid-build without updating `architecture.md` first.
- Money fields: `Int` (paise). Dates: `DateTime` with explicit timezone handling (gym's local
  timezone, stored from `Settings`).

## Forms & validation
- One Zod schema per form/action, colocated with the action (`*.schema.ts` next to the action).
- Client-side validation is a UX nicety; the server-side Zod check is the real gate.

## Testing / verification
- Every spec's "Verification checklist" must be walked manually (or with a quick script under
  `scripts/`) before the spec is marked done in `progress-tracker.md`. Don't skip this to move
  faster — the blueprint's whole premise is that untested payment/attendance edge cases are what
  break trust with a gym owner.

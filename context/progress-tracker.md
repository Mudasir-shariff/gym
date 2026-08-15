# Progress Tracker

> This is the only file in `context/` that changes constantly. Update it at the start and end of
> every work session. A brand-new chat should be able to read this file alone and know exactly
> where to pick up.

## Status legend
- ⬜ Not started
- 🔶 In progress
- ✅ Done
- 🚫 Blocked

## Specs

| # | Spec | Status | Notes |
|---|---|---|---|
| 01 | Project foundation & data model | ✅ | |
| 02 | Auth & roles | ✅ | |
| 03 | Member & membership CRUD | ✅ | |
| 04 | QR attendance system | ✅ | |
| 05 | Red-list & follow-up | ✅ | |
| 06 | Streak engine | ✅ | |
| 07 | Renewal & payments | ✅ | Owner UPI flow with manual verification |
| 08 | Add-on marketplace | ✅ | PT/Diet/Supplement catalogue with UPI and usage tracking |
| 09 | Owner dashboard & KPIs | ✅ | Actionable cards and retention metric engine built with Prisma aggregations |
| 10 | Automations & notifications | ✅ | Vercel Cron jobs and WhatsApp simulation engine |
| 11 | Owner back-office & manual operations | ✅ | Member remove/restore, manual plan change, offline payments, manual add-on grant |
| 12 | QA & launch checklist | ✅ | All tests passing, full production build succeeded without collisions or type errors |

## In progress
_(Nothing yet — update this the moment a session starts work on a spec.)_

## Done — architectural decisions log
_(One line per decision, most recent first, e.g.: "2026-08-14 — Spec 01 — used Neon Postgres over
Supabase for simpler branching during dev. Rationale: free branch-per-PR workflow.")_

## Blockers / notes for next session
_(Anything discovered mid-spec that the next session needs to know before continuing.)_

## Baseline / environment
- [ ] Postgres connection string set in `.env` (`DATABASE_URL`)
- [ ] Owner's UPI ID (`ownerUpiId`) and display name (`ownerUpiName`) set in `Settings` during
      onboarding — not an env var, this is data collected from the gym owner, required before
      Spec 07's renewal flow works
- [ ] WhatsApp Cloud API test credentials set
- [ ] `CRON_SECRET` set for `/api/cron/*` protection
- [ ] Vercel project connected (for Cron + eventual deploy)
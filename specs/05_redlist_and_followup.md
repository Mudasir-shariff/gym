# Spec 05 — Red-List & Follow-Up

## Goal
The daily no-show detection logic (callable on demand for now; wired to a real cron in Spec 10)
and the red-list UI with filters, outcome logging, and auto-resolution on return.

## Design decisions
- Exclusion rule (paused/frozen/expired/cancelled members never appear) lives in exactly one
  shared helper (`lib/redlist.ts` per `architecture.md`) — every place that computes red-list
  membership calls this helper, never reimplements the filter.
- Outcomes are a fixed enum (`WILL_RETURN|INJURED|TRAVELLING|TIMING_ISSUE|UNHAPPY|NO_RESPONSE|
  CANCELLED`) — not free text, so KPIs in Spec 09 can aggregate by reason.
- A member can only have **one open** `NoShowCase` at a time.

## Implementation steps
1. `lib/redlist.ts`: `computeAtRiskMembers()` — for each `ACTIVE` membership (explicitly excluding
   `PAUSED/FROZEN/EXPIRED/CANCELLED`), compute days since last valid `Attendance`; if ≥
   `Settings.noShowThresholdDays` (default 10) and no existing `OPEN` case, create a `NoShowCase`.
   Never create a duplicate open case for the same member.
2. Red-list UI (`(owner)/redlist`, staff has access too): table with name, phone, plan, expiry,
   last check-in, absent days, assigned trainer (nullable), last follow-up outcome, and Call /
   WhatsApp / Mark Outcome actions always visible per row (per `ui-context.md`).
3. Filters: `10–14 days`, `15–21 days`, `22+ days`, `Expiring soon` (tie into membership expiry
   date, not attendance).
4. "Mark Outcome" modal: select outcome (mandatory), notes (optional), next action date
   (mandatory when outcome implies a follow-up, e.g. `NO_RESPONSE`). Creates a `FollowUp` row —
   never edits/overwrites a prior one; case status updates (`OPEN → CONTACTED` or
   `FOLLOW_UP_DUE`).
5. Auto-resolve: hook into Spec 04's `onValidCheckIn(memberId)` — if the member has an `OPEN` or
   `CONTACTED` case, set it to `RETURNED`/`CLOSED` and record the resolution, keeping the case's
   full history intact.
6. Manual "run scan now" trigger (owner-only button or `/api/dev/run-redlist-scan` in dev) so this
   spec is fully testable before Spec 10 wires the real cron.

## Verification checklist
- [ ] A paused member with 15 days since last visit does **not** appear in the red list.
- [ ] Running the scan twice in a row does not create a second open case for the same member.
- [ ] Marking an outcome persists a new `FollowUp` row and updates the case status correctly.
- [ ] A member who returns (valid check-in) has their open case auto-resolved, and the full
      contact history remains visible afterward.
- [ ] Filters (10–14 / 15–21 / 22+ / expiring soon) return correct, non-overlapping-where-expected
      results against seed data.

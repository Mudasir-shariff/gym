# Spec 10 — Automations & Notifications

## Goal
Wire the daily no-show scan, renewal reminders, payment confirmations, and daily owner summary to
real Vercel Cron jobs, and send them via the WhatsApp Cloud API using the blueprint's exact
message templates — with consent/opt-out correctly enforced.

## Design decisions
- Every automation is a `/api/cron/*` route, protected by checking a shared secret header against
  `process.env.CRON_SECRET` — reject any request without it, even from Vercel's own scheduler
  misconfiguration (fail closed).
- Marketing consent and service/transactional consent are **separate flags** — opting out of
  marketing must never suppress a payment receipt, failed-payment alert, or renewal-due notice
  (those are transactional); a member can only stop transactional messages via an explicit
  separate opt-out, and doing so should be a deliberate, confirmed action in the UI.
- Reuse the sender/queue pattern from the existing WhatsApp mass campaign system (rate-limited,
  retried, logged) rather than building a naive fire-and-forget sender.

## Implementation steps
1. `vercel.json` cron config for:
   - Daily no-show scan (calls `lib/redlist.ts#computeAtRiskMembers`, built in Spec 05).
   - Renewal reminders (checks memberships against `Settings.renewalReminderWindows`, sends at
     most once per stage per membership, stops after verified payment/cancellation/opt-out).
   - Daily owner summary (end-of-day: today's check-ins, new red-list members, follow-ups
     completed/due, renewals paid/pending, add-on orders, tomorrow's expected PT sessions).
   - Data-quality alert scan (membership without expiry, paid order without provider reference,
     attendance correction without reason, negative stock, trainer double-booking — flag to owner,
     don't auto-fix).
2. `lib/whatsapp.ts`: sender wrapping the Meta WhatsApp Cloud API, writing a `Notification` row
   per send attempt (`SCHEDULED → SENT/FAILED`, updated to `DELIVERED/CLICKED/CONVERTED` via
   webhook if you wire delivery receipts).
3. Implement the six message templates verbatim from the blueprint (No-show care, Renewal
   reminder, Payment success, Payment failed, Streak message, PT session reminder), each pulling
   real data (`{{name}}`, `{{expiry_date}}`, etc.) from the relevant records.
4. Payment confirmation automation (from Spec 07's webhook) queues the "Payment success" template
   through this same sender/logging path rather than a separate ad hoc call.
5. Opt-out handling: a member toggling off service messages immediately stops future
   `Notification` rows from being created for them (check the flag at send-time, not just at
   schedule-time, in case it changes between scheduling and sending).

## Verification checklist
- [ ] Hitting a `/api/cron/*` route without the correct secret header returns an error and does
      nothing.
- [ ] Running the no-show scan cron twice in one day does not create duplicate open cases
      (confirms Spec 05's guard is actually being exercised by the real cron path).
- [ ] A membership that gets paid before its 3-day reminder window does not receive that reminder.
- [ ] An opted-out member receives zero service messages, but still receives a payment receipt for
      any purchase they explicitly make (transactional ≠ marketing).
- [ ] The daily owner summary content matches what a manual query of that day's data would show.
- [ ] Data-quality alerts correctly flag at least one seeded bad-data example (intentionally seed
      one edge case, e.g. a payment marked paid with no provider reference, to prove detection
      works).

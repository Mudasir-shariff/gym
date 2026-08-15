# Spec 09 — Owner Dashboard & KPIs

## Goal
The owner's daily control screen: KPI cards that each drill into an actionable list, computed with
the exact formulas from the blueprint — never a vanity chart with no follow-through action.

## Design decisions
- Every card answers one of: *who to call today, which fee is due, which payment failed, who
  returned, which add-on needs delivering* (blueprint's dashboard design rule) — if a proposed
  card doesn't map to one of these, question whether it belongs in MVP.
- Compute KPIs with real aggregate queries (Prisma `groupBy`/raw aggregate SQL where needed) —
  avoid N+1 patterns (e.g. don't loop over all members in JS to count red-list size).

## Implementation steps
1. Top cards: Active members, Today's check-ins, 7-day active members, Open no-show cases, Members
   returned after follow-up (period-scoped), Renewals due in 7 days, Renewal amount collected
   (period-scoped), Add-on revenue this month, **Payments awaiting verification (count) — links
   straight to the confirm/reject queue from Spec 07/08. Since payment confirmation is now a manual
   step, this card matters as much as the red list — it's the other thing the owner must check
   daily or renewals silently stall.**
2. Each card links to its underlying filtered list (red list, renewal pipeline, failed payments,
   returned-members list, add-on fulfillment queue) — build those simple list views if they don't
   already exist from earlier specs.
3. Retention metric formulas, implemented exactly:
   - Attendance activity rate = members with ≥1 valid visit in period ÷ active members
   - No-show recovery rate = red-list members who returned ÷ contacted red-list members
   - Renewal rate = memberships renewed ÷ eligible expiring memberships
   - On-time renewal rate = memberships renewed before expiry ÷ renewed memberships
   - Add-on conversion rate = members purchasing an add-on ÷ members shown a relevant offer
     (for MVP, "shown a relevant offer" can be approximated as "viewed the catalogue" — note this
     approximation explicitly in `progress-tracker.md`).
4. Dashboard is server-rendered with data fetched via aggregate Prisma queries, revalidated on
   each load (no need for real-time push in MVP).

## Verification checklist
- [ ] Each formula's output is cross-checked by hand against the seeded sample data at least once.
- [ ] Every KPI card is clickable/tappable into the exact list a manual read of the formula would
      produce.
- [ ] Dashboard load does not issue an unbounded number of queries relative to member count (check
      for N+1 patterns).
- [ ] No card presents a number as "guaranteed revenue" — captions stay descriptive, not promissory,
      per `overview.md`.
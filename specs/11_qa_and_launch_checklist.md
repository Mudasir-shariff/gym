# Spec 11 — Owner Back-Office & Manual Operations

## Goal
Give the Owner a full manual control surface so the app never blocks on a member self-serving:
add/edit/remove members by hand, change a member's plan mid-cycle, record an offline (cash/UPI/
bank transfer) payment, and grant an add-on manually — all going through the *exact same* core
logic as the automated flows, so KPIs and audit history never silently diverge between "the app
did it" and "the owner did it."

## Design decisions
- **No hard deletes.** "Remove member" sets `Member.status = CANCELLED` (or `BLOCKED` for a
  behavioural ban) — same enum as Spec 01/03. They vanish from active lists but every payment,
  attendance, and follow-up record stays queryable. A "Restore" action reverses this. If you
  genuinely need permanent data deletion later (e.g. a legal request), that's a separate, explicit
  feature with its own confirmation flow — never the default button here.
- **Every manual action reuses the automated flow's core function**, just triggered differently:
  - Spec 07's owner-confirm action (member self-reports a UPI payment, owner verifies) and this
    spec's direct-record action (owner enters a cash payment on the spot) both call one shared
    `recordPayment()` / `extendMembership()` in `lib/payments.ts` / `lib/membership.ts` — not two
    copies of the extend logic that can drift apart.
  - Self-serve add-on purchase (Spec 08) and a manual add-on grant both call the same
    stock/session-decrement transaction.
- **Mid-cycle plan change (upgrade/downgrade)**: show a prorated amount as a *suggestion*
  (days remaining × price difference), but let the owner override the final amount — gyms
  routinely round, waive, or negotiate in person, and the app shouldn't fight that. The override
  is logged, not hidden.
- **Role split**: this entire spec is Owner-only by default. Staff already has assisted check-in,
  outcome logging, and (per your last request) offline payment recording — but member
  removal, plan editing, and plan changes stay Owner-only in MVP. If you want Staff to do more of
  this, that's a one-line permission change in Spec 02's role check, not a schema change — flag it
  if you want it now instead of later.
- **Nothing here is a silent backdoor.** Every manual action requires a reason/note field and shows
  up, attributed to the actor, in the daily owner summary (Spec 10) — a manual override should be
  *visible*, not hidden from the very person who'd want to audit it later.

## Implementation steps
1. **Refactor payment/membership logic into shared helpers** (do this first, before building the
   UI — Spec 07's confirm action should already be calling into these, so this step is mostly
   extraction, not new logic):
   - `lib/membership.ts` — `extendMembership(membershipId, newExpiry, actor)`,
     `changeMembershipPlan(membershipId, newPlanId, amount, actor)`.
   - `lib/payments.ts` — `recordPayment(memberId, amount, method, reference | null, actor)`
     where `method` is `UPI_MANUAL | CASH | BANK_TRANSFER`. Spec 07's confirm action and every
     manual path in this spec call this one function.
2. **Member CRUD (Owner)**: Add Member (full profile form), Edit Member, Remove Member (reason +
   confirmation dialog, since this hides someone from every active list), Restore Member.
3. **Plan CRUD (Owner)**: Create/Edit/Archive Plan. Editing a plan's price must never retroactively
   change an already-created `RenewalOrder` or a `Membership` currently priced on that plan
   (same rule as Spec 03/07 — restating it here because this screen is the one most likely to
   violate it if built carelessly).
4. **Change Membership Plan (Owner)**: on an active membership — pick new plan, see prorated
   suggestion, owner can edit the final amount, choose "send member a UPI payment link for the
   difference" (reuses `lib/upi.ts` from Spec 07, lands in the same verify queue) or "record as
   paid offline" (goes straight through `recordPayment()` + `changeMembershipPlan()`). One
   `AuditLog` row with before/after plan and expiry.
5. **Record offline payment (Owner/Staff)**: member, renewal or add-on being paid for, amount,
   method, optional reference/receipt number, note. Calls `recordPayment()` then
   `extendMembership()` — same function the webhook uses. Receipt labels the method (e.g. "Paid in
   cash at front desk").
6. **Manual add-on grant (Owner)**: member, add-on, mandatory reason (complimentary / correction /
   bulk offline sale), optional payment attached (can be ₹0 or recorded offline). Runs through the
   same stock/session-decrement transaction as a self-serve purchase — a free grant still can't
   push stock negative.
7. **Daily owner summary addition** (extends Spec 10): a line listing every manual action taken
   that day — member added/removed, plan changed, offline payment recorded, add-on granted — each
   with the actor's name.

## Verification checklist
- [ ] Removing a member never deletes the `Member` row — status changes, they drop out of active
      lists, and their full history (payments, attendance, follow-ups) is still queryable.
- [ ] Restoring a removed member reinstates their prior status without creating a duplicate
      `Member` record.
- [ ] Editing a `Plan`'s price does not retroactively change any existing `RenewalOrder` amount or
      a `Membership` already on that plan.
- [ ] A mid-cycle plan change updates `Membership.plan`/`expiry` correctly and produces exactly one
      `AuditLog` entry with accurate before/after values.
- [ ] A ₹0 "complimentary" add-on grant still requires a reason, still creates an `AddOnOrder`, and
      still respects the stock/session cap — it is not invisible in the data.
- [ ] A Staff-role session cannot remove a member, edit a plan, or change a membership's plan
      (verified by direct role check, not just a hidden button) — but can still record an offline
      payment, matching the permission split above.
- [ ] Every action from this spec, taken today, shows up correctly attributed in that day's owner
      summary.
- [ ] `recordPayment()` and `extendMembership()` have exactly one implementation each, called from
      both Spec 07's confirm action and every manual path here — grep the codebase to confirm
      there's no second copy of the extend logic.
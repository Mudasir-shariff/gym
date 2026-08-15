# Spec 03 — Member & Membership CRUD

## Goal
Owner/Staff can create and manage members, plans, and memberships (including pause/freeze and
cancellation with mandatory reasons). Member can view their own profile read-only.

## Design decisions
- Status chips per `ui-context.md` (danger/warning/success/muted mapped to
  `ACTIVE/EXPIRED/PAUSED/PENDING`, etc.).
- Pausing a membership **requires** a reason (medical/travel/approved-break — keep these as a
  small fixed set, not free text only) and a start/expected-end date. This distinction matters
  because it later drives red-list exclusion (Spec 05).
- Never delete a Membership row on cancellation — set `status = CANCELLED` and keep history.

## Implementation steps
1. **Plans** (Owner only): list/create/edit/deactivate. Fields per `architecture.md`
   (name, duration, base price, discount, benefits, active toggle).
2. **Members** (Owner/Staff): list with search (by name/phone), create member, edit profile,
   set/change `status`.
3. **Memberships**: assign a plan to a member (creates `Membership` with `PENDING` or `ACTIVE`
   status + computed expiry from plan duration), pause/freeze action (reason + dates, sets
   `FROZEN`), resume action, cancel action (reason, sets `CANCELLED`).
4. Every status change writes an `AuditLog` row (actor = current user, before/after status).
5. **Member self-view** (`(member)` route group): read-only profile — current plan, status,
   expiry date. No edit capability here (renewal flow comes in Spec 07).
6. Membership history view (Owner/Staff): full timeline of status changes for a given member,
   sourced from `AuditLog`, never reconstructed by inference.

## Verification checklist
- [ ] Creating a membership computes the correct expiry from the plan's duration.
- [ ] Pausing requires a reason; the paused membership is visibly distinct (status chip) from
      active/expired.
- [ ] Cancelling never deletes the row — `status` flips, history remains queryable.
- [ ] Every status transition produces exactly one `AuditLog` row with correct before/after.
- [ ] A Member session can view their own membership but cannot edit it or view another member's.
- [ ] Plan edits (e.g. price change) do not retroactively alter already-created `RenewalOrder`
      amounts (those are locked at order time — this matters once Spec 07 exists, but the Plan
      model must already support "active/inactive" so old plans can be retired without deletion).

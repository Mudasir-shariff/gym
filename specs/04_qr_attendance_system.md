# Spec 04 — QR Attendance System

## Goal
A gate QR that rotates on a timer, a member-side camera scan flow with clear success/duplicate/
invalid/expired states, and a staff-side assisted check-in with mandatory reason and audit trail.

## Design decisions
- QR encodes a short-lived signed token (`qrSessionId` + expiry + HMAC), not the member's identity
  — the member's session identifies *who*, the QR token proves *where/when*.
- Duplicate-scan window default: 2 minutes (configurable in `Settings`).
- Assisted check-in is a first-class, equally-supported path — not a hidden fallback.

## Implementation steps
1. `QrSession` concept (can live on `Attendance` as a nullable FK per Spec 01, or a small separate
   table if you need session bookkeeping — pick one and note the decision in
   `progress-tracker.md`): generate a new signed token every N seconds (default 25s), displayed as
   a QR on an "gate display" owner/staff screen (`(owner)/gate` or `(staff)/gate`).
2. Member-side scan screen (`(member)/checkin`): request camera permission, decode QR, POST token
   to a server action:
   - Verify token signature + not expired → else show **Invalid/Expired QR** state.
   - Verify member has an `ACTIVE` membership → else show a clear blocked state (don't just fail
     silently) — e.g. "Your membership is Frozen since [date], contact the front desk."
   - Check duplicate window → else show **Already checked in** state with the time of the earlier
     scan.
   - Otherwise: create `Attendance` row (`source = QR`), return success.
3. Assisted check-in (`(staff)/checkin`): search member by phone/ID, **mandatory reason** dropdown
   (e.g. forgot phone, QR not working, walk-in guest handled elsewhere), creates `Attendance`
   (`source = ASSISTED`, `staffActorId` set, `correctionReason` set) + `AuditLog` row.
4. Attendance history view: per-member list with date/time and source, visible to Owner/Staff and
   to the member for their own record.
5. Offline fallback: out of scope for MVP unless trivial — note as deferred in
   `progress-tracker.md` rather than half-building it.
6. Wire a hook point (`onValidCheckIn(memberId)`) that Spec 05 (auto-resolve no-show case) and
   Spec 06 (streak update) will call — build it as a clean extension point now even though those
   specs land later.

## Verification checklist
- [ ] A QR token becomes invalid after its rotation window — test by waiting past expiry.
- [ ] Scanning the same member's still-valid QR twice within the duplicate window is rejected with
      a clear message, not a silent failure or a duplicate row.
- [ ] A member with a `FROZEN` or `EXPIRED` membership cannot check in via QR; the UI explains why.
- [ ] Assisted check-in without selecting a reason is blocked by validation.
- [ ] Every assisted check-in has a `staffActorId` and shows up in `AuditLog`.
- [ ] Attendance history correctly shows source (`QR` vs `ASSISTED`) per row.

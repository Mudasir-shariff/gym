# Gym Retention App — Product Overview

## The real problem (not "an app for a gym")
Most gyms already know how to get new members. What quietly kills revenue is **silent churn**:
a member trains regularly for a few weeks, attendance goes irregular, no one notices for
10–15 days, and by the time the fee is missed the member has already mentally left. A paper
register records attendance but produces no risk list, no follow-up trail, and no renewal
pipeline.

## One-line transformation
Anonymous attendance → visible habit → early intervention → timely renewal → useful add-on → measurable retention.

## What this app must do (MVP)
- Record attendance automatically via QR check-in (with an assisted fallback for front desk).
- Turn inactivity past a configurable threshold into a daily, actionable **red list** — not a report no one reads.
- Give members a visible streak/weekly-goal so the habit is felt, not just logged.
- Start renewal reminders before expiry and only extend membership after a **verified** payment.
- Offer PT / diet / supplement add-ons transparently, never pre-selected, tied to real usage.
- Give the owner a dashboard that answers five questions every day: who to call, which fee is due,
  which payment failed, who came back, which add-on needs delivering — not decorative charts.

## What this app explicitly does NOT promise
- The app cannot retain a member by itself — bad coaching, hygiene, overcrowding, or rude staff
  will not be hidden by software.
- Revenue and retention numbers depend on the owner's pricing, follow-up discipline, and member
  behaviour. Never present projected revenue as guaranteed.
- No medical, nutrition, or fitness-transformation guarantees are ever shown to a member.

## Roles (MVP)
1. **Member** — checks in via QR, sees membership/streak, renews, browses add-ons.
2. **Owner/Manager** — sees red list, manages plans/memberships/add-ons/staff, sees KPIs.
3. **Front-desk staff** — assisted check-in, member lookup, payment confirmation, follow-up logging.

**Trainer role is explicitly out of scope for MVP.** A full trainer app only gets built after the
30-day pilot proves daily usage by member/owner/staff (see Phase 2 below).

## Out of scope for MVP (Phase 2 — do not build until pilot proves the loop works)
- Full trainer mobile app, workout programming, exercise library
- Body measurement / transformation photo tracking
- Wearable integrations
- Multi-branch support
- Commission/payroll logic
- AI workout or diet recommendations
- Community challenges, referral rewards
- Complex inventory purchasing/procurement

If a feature isn't in one of the 11 specs in `specs/`, it does not get built without an explicit
new spec being written first — even if it seems small.

## Success loop to protect above all else
Record attendance → detect risk → contact early → bring the member back → collect renewal on
time → deliver useful add-ons → show the owner what worked. Every spec exists to serve one link
in this loop. If a proposed feature doesn't strengthen this loop, it waits for Phase 2.

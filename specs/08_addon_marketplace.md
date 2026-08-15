# Spec 08 — Add-On Marketplace

## Goal
PT / diet / supplement catalogue with transparent pricing, purchase flow reusing Spec 07's payment
integrity rules, and usage/stock tracking that can never go negative.

## Design decisions
- Add-ons are **never pre-selected or bundled by default** — every purchase is an explicit member
  choice (blueprint trust rule).
- PT packages track remaining session count; products track stock quantity — both must be
  decremented atomically (DB transaction) to avoid overselling under concurrent requests.
- No medical/nutrition claims in copy without attribution to a qualified professional — this is a
  content rule for whoever writes catalogue copy, not just code, but the schema should support
  storing a `qualifiedBy` field for diet add-ons.

## Implementation steps
1. `AddOn` CRUD (Owner): type (`PT|DIET|SUPPLEMENT`), title, price, validity/session count or
   stock quantity, `active` toggle, optional `qualifiedBy` field for diet-related add-ons.
2. Member catalogue screen, grouped by category, each card showing price, validity/session count
   or stock status, and (for PT) trainer name/qualification where relevant — per
   `ui-context.md` card conventions. No item pre-checked; "Buy" is always an explicit tap.
3. Purchase flow: reuse the Spec 07 pattern exactly — create `AddOnOrder` (`status = PENDING`) +
   a `Payment` row using the same `lib/upi.ts` link/QR generator (note field identifies the member
   + add-on instead of a renewal plan). Member self-reports the UTR, Owner/Staff confirms from the
   same "Payments to verify" queue built in Spec 07 (that queue should show renewals and add-on
   payments together, distinguished by a type label — don't build a second, separate queue).
   Confirming flips `Payment` to `PAID` and `AddOnOrder` to `PAID`/`ACTIVE` inside one transaction
   that also decrements stock or sets session usage.
4. Usage tracking: PT sessions decrement as they're used (simple "mark session used" action for
   Staff/Trainer-adjacent flow — since Trainer role is out of scope, this can be an Owner/Staff
   action logging against the `AddOnOrder`); block any decrement that would go negative.
5. Cancellation/refund: mirrors Spec 07 — status change, no row deletion, stock/session restored
   only if the refund logic explicitly says so (decide and document, don't leave it ambiguous).

## Verification checklist
- [ ] No add-on ever appears pre-selected/pre-checked on the catalogue screen.
- [ ] Attempting to buy the last unit of a product twice concurrently does not push stock negative
      (test with two near-simultaneous requests if possible, or reason through the transaction).
- [ ] PT session usage cannot be marked used beyond the purchased count.
- [ ] A refunded `AddOnOrder` keeps its original order history intact — status changes, row
      persists.
- [ ] Diet add-ons display a `qualifiedBy` professional reference where the field is set.
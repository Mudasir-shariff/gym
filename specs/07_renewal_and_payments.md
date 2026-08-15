# Spec 07 — Renewal & Payments

## Goal
The renewal timeline UI, Razorpay checkout, and — most importantly — a webhook-verified,
idempotent payment flow that only ever extends a membership after confirmed payment.

## Design decisions (restating architecture.md's hard rule because this is the highest-risk spec)
- **The client never marks a payment `PAID`.** Razorpay's client-side "success" callback only
  triggers a re-fetch of server state; the webhook is the sole source of truth.
- Every webhook event is matched against `Payment.providerReference` (unique) before applying any
  state change — replayed/duplicate webhooks must be no-ops on the second delivery.
- Refunds/reversals are new state transitions on the existing `Payment` row (or a linked reversal
  record) — never delete the original payment.

## Implementation steps
1. Renewal timeline UI on member home, driven by `Settings.renewalReminderWindows` (default
   14/7/3/0/+3 days from expiry) — this spec builds the *screen*; actual scheduled sending is
   Spec 10.
2. Plan selection screen: show 3/6/12-month options (from `Plan`), base price, discount, final
   payable amount, included benefits, refund/cancellation terms, per blueprint.
3. `POST /api/renewal/create-order`: server action creates a Razorpay Order + a `RenewalOrder` +
   `Payment` row (`status = CREATED`), amount locked at order-creation time (not re-read from
   `Plan` later, so later price changes don't retroactively affect this order).
4. Client checkout via Razorpay Checkout — on their client callback, just redirect to a "processing"
   screen that polls/re-fetches the `Payment` status; do **not** trust the callback payload.
5. `POST /api/webhooks/razorpay`: verify signature using `RAZORPAY_WEBHOOK_SECRET`; look up
   `Payment` by `providerReference`; if already `PAID`, return 200 and do nothing further
   (idempotency); otherwise set `PAID`, extend the linked `Membership.expiry` by the plan's
   duration, generate a receipt, write `AuditLog`, and (stub for Spec 10) queue a payment-success
   WhatsApp message.
6. Failed payment: webhook sets `Payment.status = FAILED`; membership is untouched; UI shows a
   clear retry path.
7. Refund/reversal (Owner action): triggers a Razorpay refund call, on confirmation sets
   `Payment.status = REFUNDED` or `REVERSED`; membership extension is **not** automatically undone
   by this spec (flag that as a manual owner decision/action if it needs to roll back access —
   note the decision in `progress-tracker.md`).
8. Receipt: simple server-rendered page or PDF showing amount, plan, new expiry, payment
   reference.

## Verification checklist
- [ ] Simulating the Razorpay webhook twice for the same `providerReference` extends the
      membership exactly once (test this explicitly, not just "seems to work").
- [ ] A `FAILED` webhook event never changes `Membership.expiry`.
- [ ] The client-side success redirect alone (without a real webhook call) does **not** mark a
      payment `PAID` — verify by mocking a client callback with no webhook and confirming the
      order stays `CREATED`/`PENDING`.
- [ ] Refunding a payment updates its status without deleting the original `Payment` or
      `RenewalOrder` row.
- [ ] Receipt shows the correct new expiry date matching what's actually stored on `Membership`.
- [ ] Renewal order amount reflects the price at order-creation time even if the underlying `Plan`
      price is edited afterward.

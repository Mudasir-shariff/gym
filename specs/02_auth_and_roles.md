# Spec 02 — Auth & Roles

## Goal
Phone number + OTP login for Members, and a login for Owner/Staff, with role-based route
protection so each role only ever sees its own area of the app.

## Design decisions
- NextAuth.js with a custom OTP credentials provider (mock/console-log the SMS send until a real
  provider is wired — do not block this spec on procuring an SMS vendor).
- Session must carry `role` and, for Members, the linked `Member.id`.
- Route groups: `app/(member)/`, `app/(owner)/`, `app/(staff)/`, each with a `layout.tsx` that
  redirects if the session role doesn't match.

## Implementation steps
1. Install and configure NextAuth with a Prisma adapter (or a lightweight custom session — either
   is fine, but sessions must be server-verifiable, not just a client cookie you trust blindly).
2. `OtpCode` table (or reuse `Notification`-style logging): phone, code hash, expiry (default 5
   min), attempt count, consumed bool.
3. `/login` flow: enter phone → request OTP (server action, logs code to console in dev) → enter
   code → verify → create session with correct role (looked up via `User.role`).
4. Owner/Staff can additionally log in with phone+OTP using the same flow — no separate password
   system needed unless you have a strong reason (note it in `progress-tracker.md` if you deviate).
5. `middleware.ts` enforcing: unauthenticated → `/login`; authenticated but wrong role for the
   route group → redirect to their own home (`/member`, `/owner`, or `/staff`).
6. Every server action from Spec 03 onward must re-check role/ownership server-side — this spec
   should include one small example (e.g. a "who am I" server action) proving the pattern others
   will copy.

## Verification checklist
- [ ] Unauthenticated visit to any `(member)/(owner)/(staff)` route redirects to `/login`.
- [ ] OTP expires after the configured window and a stale code is rejected.
- [ ] A Member session cannot load an Owner or Staff route (verify by directly hitting the URL).
- [ ] A Staff session cannot load Owner-only management screens if those exist yet, or is at least
      structurally blocked at the layout level for when they do.
- [ ] Session correctly resolves `Member.id` for a member login, used later by Spec 03+.
- [ ] Logging out clears the session fully (re-visiting a protected route redirects to `/login`).

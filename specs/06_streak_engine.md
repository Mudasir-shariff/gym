# Spec 06 — Streak Engine

## Goal
A configurable, fair streak/weekly-goal system shown on the member home screen, updated on every
valid check-in, that never punishes rest days or approved pauses.

## Design decisions
- Three supported rule types (`Settings` picks one gym-wide default, per blueprint):
  - `VISIT_STREAK` — consecutive **planned** workout visits completed (recommended default).
  - `WEEKLY_GOAL` — e.g. 4-of-4 planned visits in a week; resets weekly, doesn't "break" mid-week.
  - `CALENDAR_STREAK` — every calendar day (flag this as harsh; only for opt-in challenges, not
    the gym-wide default).
- Motivational copy only — no shame/urgency language, per `overview.md`'s "what the app cannot
  promise" and the blueprint's fairness rule.
- Members can disable motivational *notifications* about their streak without losing the in-app
  display.

## Implementation steps
1. Extend `onValidCheckIn(memberId)` (from Spec 04) to update the member's `Streak` row per the
   gym's configured rule type.
2. `VISIT_STREAK`: increment `currentValue` on a valid check-in; do not reset on a rest day that
   falls within the member's normal cadence — define "normal cadence" simply as: streak only
   resets if the gap since last visit exceeds a configurable grace period (default 2 days),
   **and** the gap wasn't covered by an approved pause/freeze window.
3. `WEEKLY_GOAL`: track visits within the current week (gym timezone) against `Settings` target;
   reset the weekly counter at week boundary (the actual reset job is wired in Spec 10, but the
   read/compute logic belongs here).
4. `CALENDAR_STREAK`: strict daily rule, clearly labelled in the UI as a challenge mode, not the
   default member experience.
5. Member home widget: flame icon + current value (per `ui-context.md`), best value shown
   secondarily, next-planned-visit hint where applicable.
6. Notification preference toggle on member profile (separate from marketing consent) controlling
   whether streak nudges are sent — the in-app number always still shows regardless of this toggle.

## Verification checklist
- [ ] A member with an approved pause spanning 5 days does not lose their `VISIT_STREAK` when they
      return.
- [ ] `WEEKLY_GOAL` resets cleanly at the week boundary without needing a manual fix.
- [ ] Streak value shown on the member home always matches what a manual count of `Attendance`
      rows would produce for that rule type.
- [ ] Disabling streak notifications stops the streak message template (Spec 10) but the in-app
      streak number keeps working.
- [ ] No streak copy anywhere uses shame/urgency language (quick manual review against
      `ui-context.md`'s tone rule).

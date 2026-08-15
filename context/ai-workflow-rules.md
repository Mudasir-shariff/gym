# AI Workflow Rules

These rules govern how a coding agent (Claude Code or similar) works on this project. They exist
to prevent drift across chat sessions — read this file at the start of every session, before
touching code.

## 1. One spec, one session, nothing more
- Work from exactly one file in `specs/` at a time, in numeric order, unless the human explicitly
  says to jump ahead or revisit an earlier one.
- Do not implement functionality described in a *later* spec "while you're in there," even if it
  seems convenient. If you notice a later spec depends on something not yet built, note it in
  `progress-tracker.md` under "Blockers / notes" and stop — don't build ahead.
- Do not touch files outside the current spec's scope. If a change genuinely requires editing a
  shared file (e.g. `lib/redlist.ts`, `prisma/schema.prisma`), that's expected — just don't drift
  into unrelated screens or features while you're there.

## 2. Always read context first
At the start of every session, read, in this order:
1. `context/overview.md`
2. `context/architecture.md`
3. `context/code-standards.md`
4. `context/ui-context.md`
5. `context/progress-tracker.md` (to see exactly where the last session left off)
6. The specific `specs/NN_*.md` file you're about to build

## 3. Update the progress tracker as you go, not just at the end
- Before starting: add a line to `progress-tracker.md` under "In Progress" naming the spec and
  today's date.
- After finishing: move it to "Done," note any architectural decisions made (even small ones,
  e.g. "used `html5-qrcode` instead of raw `BarcodeDetector` for Safari support") with one-line
  rationale, and list anything explicitly deferred.
- If you stop mid-spec (context window, time, or blocked), leave an honest note in "In Progress"
  describing exactly what's done and what isn't — the next session (possibly a fresh chat) depends
  on this being accurate, not optimistic.

## 4. Schema changes are not casual
- `prisma/schema.prisma` is shared across every spec. Before changing a model that earlier specs
  already depend on, check `progress-tracker.md` for which specs are marked done and confirm the
  change doesn't silently break their verification checklist. If it might, say so explicitly and
  ask before proceeding.

## 5. Never mark a spec done without running its verification checklist
- Each spec ends with a checklist. Walk it literally, item by item, before updating
  `progress-tracker.md`. "It compiles" is not the same as "it's verified."

## 6. When in doubt, follow the hard rules in architecture.md over convenience
- Especially: payment state only from webhooks, QR rotation, no hard deletes, server-side role
  checks, no client-triggered automations. If a shortcut would violate one of these, stop and flag
  it instead of taking the shortcut.

## 7. Ask before introducing a new external dependency or service
- The stack in `architecture.md` is deliberate. If a spec seems to need a new library/service not
  already named there, propose it and the reason, rather than silently adding it.

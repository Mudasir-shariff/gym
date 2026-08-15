# UI Context / Design System

## Direction
Dark, trustworthy, "real business tool" aesthetic — not a playful consumer fitness app. High
contrast, large tap targets, mobile-first (most member interactions happen one-handed at a gate or
on a treadmill). Owner dashboard prioritizes **actionable lists over decorative charts** — every
KPI card should be tappable into the list that explains it.

## Color tokens
Define these as Tailwind CSS variables / theme extension:

| Token | Value (approx) | Usage |
|---|---|---|
| `--bg-base` | near-black, `#0B0B10` | app background |
| `--bg-surface` | `#15151C` | cards, sheets |
| `--accent-primary` | magenta/pink, `#E4147A`–`#FF3D8A` gradient | primary brand accent, headline highlight, key CTAs (secondary) |
| `--accent-success` | lime green, `#C6FF3D`–`#9EDB1F` | primary payment/confirm CTA ("Pay ₹X", "Check in"), success states |
| `--status-danger` | red, `#FF4D4D` | red-list badges, failed payment, overdue |
| `--status-warning` | amber/orange, `#FFA632` | streak flame, "expiring soon," pending states |
| `--status-info` | cool blue-gray | neutral status chips |
| `--text-primary` | off-white, `#F5F5F7` | headings/body |
| `--text-muted` | `#9A9AA5` | secondary text, timestamps |

Use the magenta accent sparingly (headline gradients, brand touches); use lime green as the
primary "money/action" color for pay/confirm buttons, matching the blueprint's own screens.

## Typography
- Headings: bold, condensed sans (e.g. `Inter` or `Manrope`, 700–800 weight) — blueprint headlines
  read like "GYM APP / BLUEPRINT" in large bold type.
- Body: `Inter` 400–500, generous line height for readability at gym-floor viewing distance/lighting.
- Numbers (streak counts, KPI cards, ₹ amounts) get a slightly larger, tabular-figure treatment —
  these are glanceable, not read word-by-word.

## Component conventions (shadcn/ui base)
- **Status chips**: pill-shaped, colored background at ~15% opacity with full-opacity text/icon in
  the matching status color (danger/warning/success/info/muted) — used for membership status,
  payment status, no-show case status, add-on order status. Keep the exact enum wording from
  `architecture.md` visible in the chip (don't invent friendlier synonyms that drift from the DB).
- **Cards**: `--bg-surface` background, subtle border, rounded-xl, minimal shadow (this is a dark
  UI — depth comes from surface contrast, not drop shadows).
- **Primary action buttons** (Pay, Check-in, Confirm): lime-green fill, dark text, full width on
  mobile.
- **Secondary actions** (Call, WhatsApp, View Plan): outlined or ghost buttons.
- **Streak indicator**: flame icon + number, warning-orange accent, shown prominently on member
  home — never guilt/shame copy (per blueprint's "motivation without manipulation" rule).
- **Red-list rows**: each row is scannable in one glance — name, days absent (danger chip), last
  visit, and the three actions (Call / WhatsApp / Mark Outcome) always visible, not hidden behind
  a menu.
- **Dashboard KPI cards**: number + label + a one-line "what this means" caption, and the whole
  card is a link into the underlying list (e.g. "Open no-show cases: 32" → tapping goes to the
  filtered red list). Never a bare number with no drill-down.

## Layout
- Mobile-first for Member and Staff (assisted check-in happens at a counter on a phone/tablet).
- Owner dashboard can assume a wider viewport but must still work on a phone — owners check this
  standing at the front desk.
- Bottom tab navigation for Member role (Home / Check-in / Renew / Add-ons / Profile), matching the
  blueprint's screen structure.

## Copy tone
Hinglish/English mix matching the blueprint's message templates — short, plain, service-toned, no
manufactured urgency, no hidden terms. Reuse the exact message templates from `specs/10_*` verbatim
where the blueprint defines them; don't rewrite them into generic marketing copy.

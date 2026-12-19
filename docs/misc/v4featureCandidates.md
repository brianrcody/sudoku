# V4 Feature Candidates

---

## Tier 1 — Top Priorities

### Left-Hand Layout Mode — ✅ Done (2026-09-13)

> Shipped in `f81f343` and deployed. Specs: `rspec-004-left-hand`, `fspec-004-left-hand`,
> `vspec-004-left-hand`, `aspec-left-hand`. Implemented as a "Left-handed" header switch;
> hidden on narrow viewports, where the layout already stacks.

Move the control panel (number pad, mode toggles, action buttons) to the left of the
board. Persistent preference. The board stays centered within the panel arrangement.

### Puzzle Sharing via URL — ✅ Done (2026-11-14)

> Shipped in `6c4803e`; inspector stepping and side panel in `415ff16`. Specs: `rspec-006-puzzle-sharing`,
> `fspec-006-puzzle-sharing`, `vspec-006-puzzle-sharing`, `aspec-puzzle-sharing`,
> `tspec-puzzle-sharing`. Report: `docs/misc/v4-devmode-sharing-report.md`. Share
> moved into the hamburger menu in `c077ddf`.

Encode the puzzle's given cells into a URL parameter. A "Share" action generates and
copies the link to clipboard. Recipients start from the same givens with no progress.
Zero server infrastructure required.

### Hamburger Menu UI Consolidation — ✅ Done (2026-11-27)

> Shipped in `c077ddf` (not yet deployed; V4 deploys no earlier than 2026-12-08,
> `debug-instrumentation-open-items.md` §4.2). Specs: `rspec-008-hamburger-menu`,
> `fspec-008-hamburger-menu`, `vspec-008-hamburger-menu`, `aspec-hamburger-menu`,
> `tspec-hamburger-menu`. Reviews: `review-hamburger-menu-v1.md`, `-v2.md`. Test summary:
> `test-summary-hamburger-menu.md`.

A hamburger menu at the right end of the header, in every hand and width, holds Theme,
Left-handed, Share, Reset and Statistics (now a dialog), grouped into Game and Settings
sections for later items. New Puzzle sits beside Difficulty as one cluster, the action row
is gone, and the number pad tools are regrouped into two labelled columns.

---

## Tier 2 — Strong Candidates

### Daily Puzzle — deferred to V5 (2026-11-29)

A deterministic daily puzzle seeded from the date — same puzzle for all players on a
given day. Difficulty ramps across the week: Kiddie on Monday, scaling up to Nightmare on
Sunday. No server needed; the seed is computed client-side from the date.

### Developer Features — ✅ Done (2026-11-14)

> Shipped in `6c4803e`; inspector stepping and side panel in `415ff16`. Specs: `rspec-005-dev-mode`, `fspec-005-dev-mode`,
> `vspec-005-dev-mode`, `aspec-dev-mode`, `tspec-dev-mode`. Report:
> `docs/misc/v4-devmode-sharing-report.md`. All tools below are built except **Force
> technique**, dropped 2026-11-29 (it changes solver ordering and needs a soundness sweep).

A suite of in-app diagnostic tools, gated behind a dev mode toggle (not visible to regular
users).

**Solver step inspector** — run the solver against the current board and display each
technique it identifies, in order, with relevant cells highlighted. The canonical tool for
debugging coach output and verifying technique detection.

**Load puzzle from string** — a text input accepting an 81-character puzzle string that
initializes the board directly, bypassing the generator. Lets us reproduce bug reports and
test specific puzzles from external sources or the soundness sweep.

**Candidate overlay** — show the true computed candidate set for every cell alongside (or
instead of) the user's pencil marks. Makes solver/user state divergence immediately
visible.

**Coach step raw data viewer** — expose the `CoachStep` JSON being passed to the coach
renderer. Separates data bugs from rendering bugs without needing to instrument the code.

**Generation diagnostics** — show attempt count, rejection reasons, and the technique
profile of the generated puzzle. Useful for tuning retry limits on harder tiers and
confirming difficulty ratings.

**Force technique** (dropped 2026-11-29) — instruct the solver to skip lower-ranked techniques and surface a
specific one next. Lets us test coach rendering for a technique without constructing a
board that naturally reaches it.

---

## Tier 3 — Later

### Death March (Curated Puzzle Set)

Bring back "Death March" as a hand-curated set of puzzles that are beyond the solver's
capabilities — puzzles requiring techniques the solver cannot execute (forcing nets, pattern
overlay, etc.). Since these cannot be coached, they are presented as a pure challenge with
no hint support. Keeps the name meaningful as a true ceiling, distinct from the generated
tiers.

### Favorites and History

Let players star puzzles and revisit completed ones. Stored locally. Pairs naturally with
sharing — a shared puzzle could also be saved to favorites.

### Timer and Personal Bests

Per-difficulty solve time tracking with a personal leaderboard. Adds replay motivation
without requiring a server or accounts.

---

## Tier 4 — Backlog / Low Priority

### Pencil Mark Assist Modes

Optional auto-fill of candidates on cell selection, and/or auto-removal of pencil marks
when a digit is placed. Quality-of-life for players who find manual bookkeeping tedious.

### Coach on Demand / Nudge Mode

A lightweight "nudge" hint that surfaces a single next step without opening the full
coach. For players who want occasional help without full hand-holding.

### Mistake Highlighting Toggle

Some players want errors flagged immediately; others prefer to discover them. Make this
a player preference rather than a fixed behavior.

### Accessibility: Colorblind and High-Contrast Modes

Explicit support for common colorblindness types (deuteranopia in particular conflicts
with red/green error highlighting). Separate from general theme selection.

---

## Before V4 Closes — Review With the Product Director

Raised during the menu shortcut work (fspec-008 A1, 2026-11-28). Details:
`aspec-hamburger-menu.md` §18, `review-hamburger-menu-v3.md`.

- **Single-letter shortcuts and WCAG 2.1.4** (fspec-008 §14 N2): `P`, `C` and `M` cannot be
  turned off or remapped. **Implemented 2026-11-29 as amendment A2** (rspec-008 §5,
  fspec-008 §5.7), reviewed, Product Director UX sign-off 2026-11-30: a "Quick keys"
  menu setting. Digits stay always on (accepted gap); `aria-keyshortcuts` is dropped while
  off.
- **Fixed 2026-11-29. Dialogs did not isolate keys:** clicking the Statistics text moved
  focus to `body`, so Escape did not close it and game keys reached the board; game keys
  also reached the board from the confirmation dialog.
- **Fixed 2026-11-29, for all game keys. Modified `P` and `C`:** Ctrl+P toggled the mode;
  Ctrl+C ran Coach.
- **Fixed 2026-11-29, also on the Statistics… item. Held Enter on the menu button** opened
  the menu, then activated Statistics….
- **Not changing (decided 2026-11-29). Right-click with the menu open** leaves it open with
  focus on `body`; Escape then does not close it (Escape part from reading the code).
- **Late cell focus:** `M` within about 10 ms of an arrow key or Home is lost. Low player
  impact. **Deferred, possibly dropped (decided 2026-11-29):** wait to see whether it ever
  occurs in production.

### Close-Out Work (agreed 2026-11-29)

- **`.htaccess` revalidation headers** (`debug-instrumentation-open-items.md` §4.2).
  Done 2026-11-30: uploaded and checked on the live site. **Deploy V4 no earlier than
  2026-12-08,** when copies cached under the old 7-day policy have expired. Keep `.htaccess`
  in place until then and in the V4 upload; repeat the checks after deploying.
- **Deployment docs.** Done 2026-11-30: `aspec-overview` §9 no longer cites a missing
  `deploy.txt`, and the README lists what to upload.
- **Full suite run with a new coverage baseline.** Done 2026-11-29 with A2: 3048 passing,
  0 failing, 8 pending (`coverage-hamburger-menu-a2.md`). Repeat if code changes before V4 closes.
  Repeated 2026-12-18 after the post-sign-off fixes: 3064 passing, 0 failing, 8 pending, 97.45%
  branch (`SignOffV4.md`).
- **Final delta review.** Done 2026-12-18: the four post-sign-off fix commits were reviewed
  (`review-v4-final-delta.md`); its one blocker, modified arrows swallowed by the menu, is fixed.
- **Screen reader test,** including the menu, `M`, and both dialogs, which can now take
  focus themselves. Guide: `screen-reader-verification.md`. Product
  Director pass done 2026-11-30: accepted for V4; improvements are a V5 candidate
  (`v5featureCandidates.md`).
- **Doc check.** Done 2026-11-30: `next-session.md` marked superseded; `fspec-002` and
  `fspec-003` corrected where found to differ from shipped behavior and marked Final; `tspec-coach` and
  `tspec-harder-tiers` statuses set.

- **PERF-D2/D4 soft targets.** Accepted as is 2026-12-01
  (`debug-instrumentation-open-items.md` §3.6).
- **Coverage and performance reports.** Done 2026-12-01: `SignOffV4.md` links the V4 reports,
  in place of V4 versions of the V3 ones, and records Reviewer sign-off for every V4 feature.

- **Pre-generation cache refill** (`debug-instrumentation-open-items.md` §4.4). Deferred to V5
  (2026-12-01); see `v5featureCandidates.md`.

- **Safari and Firefox checks.** Not done: the Product Director accepted Chromium only for V4
  (2026-12-18).

**V4 closed 2026-12-18:** Product Director sign-off recorded in `SignOffV4.md`; tagged `v4.0`.

---

## Post-V4 Engineering — Point Release Candidate

### Code Coverage to 100% Branch

V4 shipped with project-wide coverage accepted below the 100% branch exit criterion
(decision 2026-11-27). Measured at `35c25e5` plus the working-tree defect fixes: 2757
passing, 0 failing, 10 pending; 98.32% statements, 97.01% branch. Every file in `js/dev/`
is at 100% branch. All remaining gaps predate the debug-instrumentation feature.

The bulk of the shortfall is in two files:

| File | Branch | Stmts |
|---|---|---|
| `js/ui/coachOverlay.js` | 78.78% | 71.38% |
| `js/coach/analyzer.js` | 87.2% | 92.22% |

Smaller gaps: `ui/numpad.js` 76.31%, `ui/themes.js` 83.33%, `ui/stats.js` 85.71%,
`ui/coach.js` 88.42%, `ui/srLive.js` 88.88%, `generator/fillGrid.js` 88.23%,
`generator/rater.js` 80%, `ui/grid.js` 90.62%, `ui/winBanner.js` 90.9%,
`ui/keyboard.js` 91.8%, `ui/dialog.js` 92.85%, `providers/hintProvider.js` 94.73%,
`ui/controls.js` 94.87%, `main.js` 95%, and single-branch gaps in `state.js`,
`pipeline.js`, `clientGenProvider.js`, `uniqueness.js`, `coloring.js`, `xyWing.js`,
`events.js`.

Scope for the point release: close each gap with a test, or record it as unreachable and
remove the dead branch where that is safe (e.g. `pipeline.js:172`'s `?? tier`). Some
`main.js` guards need integration tests; see `coverage-debug-instrumentation.md` Phase 1B.
Reproduce the measurement with `CodeCoverageV2.md` §6.

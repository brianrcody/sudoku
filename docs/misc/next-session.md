# Next Session — Post-v1 Backlog

> **Superseded 2026-11-30; kept as history.** Nothing below is a current plan. V2 and V3 have
> shipped since. Remaining V4 work is in `v4featureCandidates.md`; V5 candidates are in
> `v5featureCandidates.md`. Checked against the code on 2026-11-30:
>
> - **Done:** CT-NT3–NT5, CT-W1, CT-SR1/SR2, CT-HP1, CT-HK1, CT-A11y3–6, CT-PERF1 and SS1–SS19
>   exist, including the SS19 precondition. The SS16 correction is in `tspec-coach`. The
>   cold-start parity item is covered by the PERF-NEW per-attempt budgets (all tiers but
>   Diabolical, which `perf.test.js` explains). The coverage figures are out of date (`state.js` is at 99.14%
>   branch).
> - **Still open:** fixtures `rank06` and `rank09Col` (`coach-fixture-tracker.md`); `run.js`
>   still writes HTTP URLs and has no coverage gate (`tspec-001` §3.12 now says so).
>   Per-file coverage gaps belong to the post-V4
>   point release.
> - **Not checked:** Hard generation on slow hardware; grid clipping below about 220 px.

v1 is **signed off** as of 2026-04-30. All iteration exit criteria
addressed. Sign-off artifacts in `docs/misc/`:
- `CodeCoverageV1.md`
- `PerformanceV1.md`
- `UXReviewV1.md`

---

## TOP PRIORITY (next session): V2 UX milestone checkpoint

The Reviewer pass on the post-V2-sign-off diff is **COMPLETE** (see below).
The sole remaining V2 exit criterion is the **UX milestone checkpoint** —
the user reviewing the app independently and approving UX. Once that lands,
V2 closes and we move to V3 planning (`docs/misc/v3featureCandidates.md`).

**Sign-off housekeeping (not blockers):**
- `CodeCoverageV2.md` is stale (SS19 + the new `mutated` branch). Regenerate
  as part of closing V2.
- Non-blocking review Observation B: add an explicit `givens[1] !== 0`
  precondition assertion to the SS19 test for robustness.

### Post-V2-sign-off Reviewer pass — COMPLETE (2026-05-29)

Engaged the Reviewer (`docs/agents/reviewer.md`) on the diff that landed
after the V2 Reviewer pass and sign-off artifacts. Report:
`docs/misc/review-post-v2-signoff-v1.md`. **Full sign-off** on all three:

- **Keyboard navigation through given cells** (`15e0954`): arrow/Tab/Home
  stop on givens; click/tap blocked; digit/Clear/Hint disabled and number
  keys no-op when a given is selected.
- **Win-banner color fix** in Coffee Shop theme (`f654edf`).
- **Coach-mutation fix** (`be7e23d`): the `PEN_ENTER` coach block is gated
  on `_applyPenEnter`'s `mutated` return, so a no-op fill (given cell,
  same-digit, or won board) no longer ends a session or shows a recap.
  Surfaced + fixed three coach integration tests that had encoded the bug
  (analyzer fixtures carry no `solution` field, so `loadFixturePuzzle` had
  aliased `solution = givens`, making "correct fill" steps digit-0 no-ops).
  Added SS19 as a regression guard. Specs: `aspec-coach-ui.md` §4.1,
  `tspec-coach.md`.

Reviewer found **one blocker**, now resolved: `fspec-001-v1.md` was stale
vs. the keyboard-nav change (§4.2 still said givens are "skipped"; §5.2 Home
→ "first non-given cell"; §5.2 prose → "first available player cell"). The
implementation and all three aspecs were correct — only the fspec lagged.
Resolved same session: §4.2/§5.2/§14.2 updated to match. The Reviewer also
evaluated and **agreed** with leaving `fspec-002-coach.md` unchanged (a no-op
places no digit, so the "fills a coached cell" trigger is genuinely not met).

---

## V2 sign-off — in progress (UX checkpoint remains)

Systemic full-suite flakiness — the last blocker — is **RESOLVED**
(2026-05-22, commit `f9e69db`, pushed). The "all tests pass" V2 exit
criterion is now met: 646 passing, 0 failing, 10 pending, verified green
across 5 consecutive full runs.

Root cause was a false readiness signal, not browser resource pressure:
the grid renders all 81 `.cell` divs at mount, *before* the boot-time
worker puzzle lands, so `waitForPuzzle`'s bare cell-count check resolved
early. The in-flight `PUZZLE_LOADED` then fired at a nondeterministic
point inside the test body and reset `coachSession` to `null`, producing
the rotating "expected null to not equal null" failures (CT-CA3, CT-S1,
CT-SR1/SR2, …). Fix: `waitForPuzzle` in all 5 integration files now also
waits for `state.puzzle !== null` (the pattern `a11y.test.js` already
used), so no in-flight `PUZZLE_LOADED` remains to fire mid-test. Also
raised PERF-NEW-medium budget 1000→1500ms for generation timing under
full-suite contention.

**Remaining for V2 sign-off:** the UX milestone checkpoint with the user.
Sign-off artifacts shipped (`CodeCoverageV2.md`, `PerformanceV2.md`, commit
`8732af5`); `CodeCoverageV2.md` needs a regen for SS19 + the `mutated` branch.
The post-V2-sign-off Reviewer pass is complete (see TOP PRIORITY above) and
the suite is clean.

### V2 Reviewer pass — COMPLETE (2026-05-22)

Five-agent spec-fidelity review done; reports in `docs/misc/review-*-v2.md`.
Two findings fixed (B1 analyzer text regression, D1 C-shortcut spec
amendment) + doc nits, all committed. Post-review suite cleanup also
committed: won-state Coach reconciliation (disabled on win), a genuinely
inconsistent fixture (analyzer:515/CT-NT4), and the GF19 detached-iframe
storage fix. The systemic flakiness that remained afterward is now also
resolved (see TOP PRIORITY above); sign-off artifacts + UX checkpoint remain.

---

## Flaky test remediation — remaining lower-priority items

Items 1–3 completed 2026-05-22. Suite: 579 passing, 0 failing, 36 pending.

**Completed:**
1. ~~`state.js` — `RESTORE_SESSION` now clears `undoSnapshot` (production bug fix).~~
2. ~~GF6 — digit derived from board; row-selection loop strengthened.~~
3. ~~GF19 — readiness poll strengthened; unconditional assertion; iframe1 removed before seed.~~

**All items complete.** Flaky test remediation fully done 2026-05-22.

**Deferred integration tests CT-W1/CT-SR1/CT-SR2/CT-HP1 written (2026-05-22).**
coach.test.js was also registered in setup.html (it had never been included).
CT-W1 and CT-NT4 bugs fixed (2026-05-22): CT-W1 now uses the natural generated
puzzle (rank01 has no solution field); CT-NT4 fixture updated to a zero-candidate
board that deterministically returns reason:'inconsistent'. Systemic flakiness under
the full suite was subsequently RESOLVED (commit `f9e69db`) — see TOP PRIORITY above.

---

## Backlog

### Rank fixtures (incremental, ongoing into V3)

The 37 pending tests are coach analyzer rank fixtures awaiting rank-clean board
collection. Progress is necessarily incremental — add fixtures opportunistically as
suitable boards are encountered. See `docs/misc/coach-fixture-tracker.md`.

### Flaky test diagnosis — completed 2026-05-22

Full remediation plan: `docs/misc/flaky-test-remediation.md`. Summary:

**W5 — patched (2026-05-20), not structurally fixed.** See plan §3.

**PERF-NEW-hard — resolved (2026-05-20).** Budget raised from 1000 ms to 2000 ms.

**GF6 — diagnosed (2026-05-22), fix queued.** Root cause confirmed: hardcoded `digit: 5`
collides with givens probabilistically. Fix: derive a unit-free digit from the board.

**GF19 — diagnosed (2026-05-22), has production bug.** Root cause confirmed: the restore
path (`main.js`) dispatches `PEN_ENTER` with `fromHint: true`, which still sets
`undoSnapshot`. `RESTORE_SESSION` does not clear it. After a successful restore,
`undoSnapshot` is non-null — meaning users can Undo a restored move from a previous
session. The test was passing falsely (iframe1's debounced persistence writer was racing
the localStorage seed, causing iframe2 to generate a fresh puzzle instead of restoring).
Fix: `RESTORE_SESSION` in `state.js` must clear `undoSnapshot`. Test also needs
hardening. See plan items 1 and 3 in "Next up" above.

### Integration test gap — CT-NT3: coach 'error' toast

The no-technique integration tests (CT-NT1, CT-NT2) cover the `'complete'` path only.
The `'error'` path (non-conflicting wrong digit detected before solver runs) is covered
by unit tests but has no integration test counterpart.

**CT-NT3 (to add):** Load a puzzle, pen a wrong non-conflicting digit into an empty cell
(digit differs from `solution[i]` and does not appear in any given peer of that cell),
press Coach, assert the recap element is visible with `.error` class and text includes
"board has an error". The toast mechanism is already validated by CT-NT1; the primary
value of CT-NT3 is confirming the end-to-end wiring of the new `reason === 'error'`
branch through the live DOM.

### Integration test gap — CT-NT4: context-aware coach error toast

The context-aware error message (added 2026-05-19) has no integration test coverage.

**CT-NT4 (to add):** Load a puzzle; trigger an `'error'` recap by following a coach
suggestion and filling the wrong digit; wait for the recap to auto-dismiss; press Coach
again; assert the error toast text includes "That suggestion didn't work out". This
confirms the `_lastSessionHadErrorRecap` flag is set and read correctly through the live
DOM, end-to-end.

### Coach test policy — fixture gate

Do not write coach tests for cases that do not yet have a rank-clean fixture. A test
written against a missing fixture is speculative and will require rework once the real
board is captured. The fixture must exist first; the test follows.

See `docs/misc/coach-fixture-tracker.md` for current fixture status.

---

### Coach tests — completed 2026-05-21

SS1–SS18 (all active), CT-NT2 fix, CT-NT3, CT-NT4, CT-NT5, CT-HK1, CT-A11y3–CT-A11y6,
CT-PERF1 implemented and passing. Suite: 538 passing, 0 failing, 37 pending.

**SS16 spec correction:** `tspec-coach.md §3.2` claims `COACH_FILL_RECAP` fires before
`COACH_END` in the natural win path. This is wrong. `ON_COMPLETION_EVALUATE` is dispatched
inside `_applyPenEnter` (before PEN_ENTER's own coach block executes), so `COACH_END` fires
first. `COACH_FILL_RECAP` never runs in the win path. SS16 test asserts actual behavior:
`won=true`, `coachSession=null`, `COACH_END` in emit sequence.

---

### Coach integration tests — remaining unblocked (no fixture dependency)

Four technique-agnostic integration tests can be written without new fixtures:

- **CT-W1** (P1): Win while a coach fill session is active. Uses a completePuzzle-style board (80 givens, 1 empty); assert win banner visible, recap NOT visible, `coachSession === null`.
- **CT-SR1** (P1): Second Coach press while session active resets to a fresh session. Uses rank01; verify `COACH_END` emit fires between the two `COACH_START` emits.
- **CT-SR2** (P2): Coach pressed while error toast is visible dismisses it immediately and runs fresh analysis. Trigger by completing the puzzle then pressing Coach, then pressing Coach again before the toast expires.
- **CT-HP1** (P2): Hint button dismisses session when coach panel is open. Uses rank01; press Coach, select coached target (opens panel), click Hint; assert `coachSession === null`, panel closed, recap not visible.

---

### Coach tests — unblocked work for QE Test Writer

The tspec at `docs/tspecs/tspec-coach.md` identifies work that can proceed without new
fixtures. **Use tspec IDs throughout** — several IDs below differ from earlier drafts of
this note; the tspec is authoritative.

- **SS1–SS18** — session reducer unit tests. Use stub helpers; no board fixtures needed.
  SS18 note: `ERASE_ALL_PENCIL` has a `_hasNoPencil()` guard and is a no-op when pencil
  is all zeros. Start from an elimination session with auto-reveal (pencil bits set) so
  the action actually fires.
- **CT-NT2 fix** — change wait from 3500 ms to 5500 ms (code uses a 5000 ms timeout);
  add intermediate assertion that the toast is still visible at 3500 ms.
- **CT-HK1** — keyboard `C` focus-tag guards for `INPUT`, `SELECT`, `TEXTAREA`. Creates
  those elements inside the iframe and dispatches keydown events. **CT-KB1 and CT-KB2**
  (body focus and BUTTON focus — both trigger) are already implemented — do not re-implement them.
- **CT-A11y3–CT-A11y6** — ARIA and keyboard accessibility tests. Technique-agnostic.
- **CT-PERF1** — `analyze()` performance gate. Use the **rank-03** fixture (rank03 is
  Complete in the tracker). The tspec §3.3 says rank04 but that fixture is Pending.
- **CT-NT3** — wrong non-conflicting pen → error toast. Uses rank01 (Complete).
- **CT-NT4** — genuinely inconsistent board → contradiction toast. Uses
  `noTechniqueInconsistent` fixture (already present in fixture file and unit-tested).
- **CT-NT5** — context-aware error toast after a prior error recap. Uses rank01. Run in
  its own `describe` with a fresh iframe (per R8 in tspec) to clear `_lastSessionHadErrorRecap`.

**CT-NT4 and CT-NT5 correspond to what an earlier draft of this note called CT-NT4** —
that draft skipped the inconsistent-board case and mis-numbered the context-aware toast.
The tspec numbering is correct.

**Fixture status note:** `tspec §5` calls rank04/05/06 "Present", but the fixture tracker
marks all ranks 4–15 as **Pending** (the tspec uses "Present" loosely to mean data exists
in the file, not that the boards are rank-clean). The tracker is authoritative. Do not
uncomment or enable any AN test block for ranks 4–15.

Brief the QE Test Writer on the tspec, instruct it to implement only this unblocked set,
and explicitly tell it to skip any test whose fixture is listed as Pending in the tracker.

---

### Coach fixtures — Andrew Stuart extraction (completed 2026-05-21)

Built `js/tests/fixtures/puzzles/coach/_extract.js` — a dev CLI that advances an AS
puzzle string to the rank-N floor and verifies rank-cleanliness against our analyzer.
Sourced puzzles from sudokuwiki.org and filled 13 of 18 pending slots.

**Complete:** ranks 4, 5, 8 (row + col orientations), 9/9Row, 10, 11, 12 (Rule 2 +
Rule 4), 13, 14Short, 14Long.

**Still pending:** rank06, rank07, rank09Col, rank15, rank05OneElimCell. The rank06/07
AS candidates were solved before reaching those ranks; rank09Col only fired row-locked
in all tested puzzles; rank15 AS URL was not found. The `rank06`, `rank07`, `rank15`
exports in `index.js` are invalid placeholders (fire at ranks 3, 1, 1 respectively) —
do not uncomment those AN test blocks until real fixtures replace them.

See `docs/misc/fixture-sourcing-strategy.md` for the full AS puzzle catalog and
`docs/misc/coach-fixture-tracker.md` for per-slot status.

**Completed 2026-05-21:** Uncommented AN test blocks for all 13 Complete fixtures
(AN1–AN2 rank04/05, AN6–AN8 rank08/transpose, AN9 rank09, AN11 rank10, AN13 rank11,
AN14–AN15 rank12/Rule4, AN16 rank13, AN17–AN18 rank14Short/Long). Added new describe
blocks for rank08Transpose, rank12Rule4, rank14Long. Added `complexityAcknowledged`
field to fixture expected objects. Fixed `puzzleOf` helper to merge playerPen into
givens so candidate computation is correct without needing puzzle.solution.
Suite: 573 passing, 0 failing, 38 pending.

AN3 (rank05OneElimCell), AN4 (rank06), AN5 (rank07), AN10 col-orientation (rank09Col),
AN12 (rank10 col-orientation), AN19 (rank15) remain blocked on pending fixtures.

---

### Coverage gate plumbing

The documented `npm test` → `npx c8 report` flow doesn't work because
`run.js` writes coverage with HTTP URLs but `c8` expects `file://` URLs
in `coverage/tmp/`. Also, tspec §3.12 says `run.js` should fail nonzero
below 100% coverage but doesn't. See `CodeCoverageV1.md` §7.1 for the
URL-rewrite shim.

### `js/game/state.js` branch coverage

At 73.84% branch coverage, this is the highest-priority real gap
(as opposed to defensible boot/guard branches in `main.js`). The
reducer's correctness depends on every conditional arm being covered.
See `CodeCoverageV1.md` §7.2.

### Other coverage gaps

Per-file gap list in `CodeCoverageV1.md` §2. The gap classification
framework in §5 separates "needs test" from "candidate for `c8 ignore`"
from "worker-only path needing direct-import test."

### Cold-start perf parity tests

`SYS3` gates death-march cold-start at <5 s. There's no equivalent
gate for kiddie/easy/medium/hard cold-starts (PERF-NEW-* measures
warm-cache, which is what users typically experience). Low-effort
addition if useful. See `PerformanceV1.md` §4.1.

### Hard puzzle generation on slow hardware

Hard puzzle warm-cache time was 560 ms — closest call on the perf
budget (1.8× headroom vs. >4× for everything else). Worth a sanity
check on a 5+ year old laptop or throttled mobile CPU. See
`PerformanceV1.md` §4.2.

### Narrow-window grid clipping (local-dev only)

Below ~220 px viewport width, the bottom of the grid clips on
`localhost:3001` but not on production. CSS is identical between
environments so the divergence is a server-delivery quirk. Investigate
only if it surfaces in production. Proposed fix is a one-liner
(`line-height: 1` on `.cell` in `css/grid.css`).

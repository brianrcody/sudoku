# V4 Coverage, Performance and Review Sign-Off

**Date:** 2026-12-01; updated 2026-12-18 with a final full run and a delta review (§Final delta).
**Scope:** coverage, performance and Reviewer sign-off only, as of `5672414`. Replaces V4 versions of
`CodeCoverageV3.md` and `PerformanceV3.md`. Nothing was rerun for this page; figures come
from the linked reports. The release sign-off is recorded below.

**V4 release sign-off: Product Director, 2026-12-18,** after hands-on testing of the deployed
site, at `45aa2d6` (tagged `v4.0` with this record). Browser coverage accepted as Chromium only;
no Safari or Firefox pass was made.

## Coverage

**Accepted under the V4 waiver** (Product Director, 2026-11-27): 100% branch on new and
changed code; the project-wide shortfall goes to the post-V4 point release.

Current baseline: 98.78% statement, 97.45% branch, 98.95% function, from the final V4 run
on 2026-12-18 (the four post-sign-off fixes plus the delta-review fix; see Final delta
below). Suite: 3064 passing, 0 failing, 8 pending. The earlier A2 baseline was 97.43%
branch ([Quick keys (A2)](coverage-hamburger-menu-a2.md)).

| Feature | Branch, project-wide | Report |
|---|---|---|
| V3 baseline | 91.88% | [CodeCoverageV3](CodeCoverageV3.md) |
| Left-hand layout | 91.94% | [coverage](coverage-left-hand.md) |
| Developer mode and sharing | 93.50% | [coverage](coverage-devmode-sharing.md) |
| Debug instrumentation | 97.01% at merge | [coverage](coverage-debug-instrumentation.md), [open items §3.1](debug-instrumentation-open-items.md) |
| Hamburger menu | 97.25% | [coverage](coverage-hamburger-menu.md) |
| Menu shortcut `M` (A1) | 97.39% / 97.37%, two runs | [coverage](coverage-hamburger-menu-a1.md) |
| Quick keys (A2) | 97.43%, one run | [coverage](coverage-hamburger-menu-a2.md) |
| Final V4 (2026-12-18) | 97.45%, one run | this page |

## Performance

**Accepted.** No hard 1 s bound was exceeded in the final runs reported below. Cold
generation is judged per attempt (decision 2026-11-21).

| Area | Result | Report |
|---|---|---|
| Generation, coach and base actions | V3 figures; Medium and Hard tails resampled in V4 | [PerformanceV3](PerformanceV3.md), [open items §3.4](debug-instrumentation-open-items.md) |
| Left-hand toggle | Under 1 s, asserted by SYS7 | [summary](test-summary-left-hand.md) |
| Load and share | At most 444 ms, page boot included | [summary](test-summary-devmode-sharing.md) |
| Solver step inspector | At most 50 ms on an unrateable board | [summary](test-summary-devmode-sharing.md) |
| Hamburger menu | All budgeted lines within budget; cold difficulty change reached 598 ms once | [summary](test-summary-hamburger-menu.md) |
| `M` | At most 78.2 ms to after the next frame, 6× CPU throttle | [summary](test-summary-hamburger-menu-a1.md) |
| Replay, PERF-D2 and PERF-D4 | Soft expectations missed; accepted | [open items §3.6](debug-instrumentation-open-items.md) |

## Review

**Every V4 feature has a Reviewer sign-off with no open blockers.** No review was run for this
page; the commits touching `js/` (tests excluded), `css/` and `index.html` from `f81f343` to
`5672414` were matched to the review records.

| Feature | Commits | Sign-off |
|---|---|---|
| Left-hand layout | `f81f343` | [v1](review-left-hand-v1.md) |
| Developer mode and sharing | `6c4803e` | [v1](review-devmode-sharing-v1.md) |
| Developer mode at `35c25e5`: inspector stepping and fill | `415ff16`, `a4defe6`, `fff6319` | [v2](review-devmode-v2.md), [inspector fill v1](review-inspector-fill-v1.md) |
| Debug instrumentation, with defects 1.1–1.3 | `09dee45`, `e7fe359`, `35c25e5` | [v2](review-devmode-v2.md); supersedes the [v1](review-debug-instrumentation-v1.md) verdict |
| Hamburger menu | `c077ddf` | [v2](review-hamburger-menu-v2.md), on top of [v1](review-hamburger-menu-v1.md) |
| Menu shortcut `M` (A1) | `0090c48` | [v3](review-hamburger-menu-v3.md) |
| Quick keys (A2) | `4dd7d83` | [v4](review-hamburger-menu-v4.md), delta recheck included |
| Final delta: post-sign-off fixes | `f1c21a1`, `c258759`, `d72cf30`, `20c1a96` | [final delta](review-v4-final-delta.md): one blocker, fixed; see its Disposition |

**Debug instrumentation blocker B1.** v1 withheld sign-off over one blocker. The Product Director
withdrew it on 2026-11-16 (fspec-007 D-36). v2 checked the result and the five scheduled fixes
and signed off at `35c25e5`.

**Changed without a Reviewer pass:**

- `dd12413`: the DEV badge attribute (v2 finding N1), accepted by the Orchestrator without
  re-review, with unit and integration tests. `js/dev/` is unchanged since.
- `3b4a279`: generation attempt budgets, a Product Director decision outside the reviewed specs.
- Standalone fixes, which need no Reviewer pass (Product Director, 2026-11-28): `4badacc`
  (difficulty change), `cfd6809` and `ee5e5be` (coach text), `9dbe179` (dialog and key
  handling), `ecc73ae` (live region role). Their inclusion under that rule is the
  Orchestrator's classification.

## Final delta (2026-12-18)

Before the V4 release sign-off, the four application-code commits after `0536832` were
reviewed (table above). The Reviewer's one blocker (the menu button, and as hands-on testing
showed, the open menu, swallowed Alt+Left/Right; fspec-001 §5.2) and three doc and test-ID items were fixed. The final full run passed with the
coverage above, and every budgeted performance line stayed within its bound (share link load
during Diabolical generation: 504 ms, page boot included).

## Limits

- Per-feature numbers come from different trees and runs, mostly on a noisy desktop.
- No performance figures are recorded for A2 or for PERF-D1, D3 and D5–D8; the tests with
  hard bounds pass in the suite.
- Performance was measured in Chromium (the suite) and Node (solver sampling), not Safari.
- Worker-side code is not collected by the coverage runner.

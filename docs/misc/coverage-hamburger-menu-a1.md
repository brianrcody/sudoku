# Code Coverage Report: Hamburger Menu, Amendment A1

**Date:** 2026-11-28
**Runs:** full-suite runs 1 and 3 (3005 passing, 0 failing, 8 pending)
**Tool:** c8, per `CodeCoverageV2.md` §6
**Target:** 100% branch on new and changed code; the project-wide figure is waived for V4.
**Status: met.** Both runs agree on the files below.

Project headline, run 1 / run 3: statement and line 98.77 / 98.75%, branch 97.39 / 97.37%,
function 98.95 / 98.95%.

| File | Statement | Branch arms, file-wide | Changed-line arms | Uncovered arms (pre-existing, outside the diff) |
|---|---|---|---|---|
| `js/ui/menu.js` | 100% | 141 / 141 | **17 / 17** | none |
| `js/ui/dialog.js` | 100% | 15 / 16 | **1 / 1** | 118 (`close()` before mount) |
| `js/main.js` | 100% | 89 / 93 | **2 / 2** | 265, 266 (`_isInProgress` guards), 314, 315 (`_saveState` guards) |

Changed lines are those `git diff -U0 HEAD` marks as added; an arm counts if it or its
decision starts on one. The lines for `main.js` were 264–265 and 313–314 before A1 moved
them by one. `index.html` is outside c8's scope; HMI25 and HMT10 cover its attribute.

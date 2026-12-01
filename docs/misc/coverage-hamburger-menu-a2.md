# Code Coverage Report: Hamburger Menu, Amendment A2 (Quick keys)

**Date:** 2026-11-29
**Run:** one full suite run: 3048 passing, 0 failing, 8 pending. Uncommitted tree on 66a7de8,
including the Quick keys rename and the `aria-keyshortcuts` change. The tree was unchanged
from before the run to after it (checksums of all modified and untracked files).
**Tool:** c8, per `CodeCoverageV2.md` §6, into a temporary directory.
**Target:** 100% branch on new and changed code; the project-wide figure is waived for V4.
**Status: met.**

Project headline: statement and line 98.78%, branch 97.43%, function 98.95%
(A1: 98.77 / 97.39 / 98.95, run 1).

| File | Branch, file-wide | Uncovered lines reported | On lines A2 changed |
|---|---|---|---|
| `js/ui/letterShortcuts.js` | 100% | none | none |
| `js/ui/menu.js` | 100% | none | none |
| `js/ui/keyboard.js` | 93.05% | 21, 56–57, 76 | none |
| `js/ui/coach.js` | 90.09% | branch arms at 82, 147, 200, 273, 355, 356, 372, 417 | none |
| `js/main.js` | 95.69% | 268–269, 317–318 | none |

A2 changed `keyboard.js` 8, 12, 64, `coach.js` 14, 85–86, `main.js` 10, 51, 54, 214, and the
`menu.js` lines in the diff. No uncovered branch arm starts on any of them. `index.html` and
CSS are outside c8's scope; HMI25 covers the attribute's absence from the source.
One run only, so run-to-run variation in randomized code is not measured.

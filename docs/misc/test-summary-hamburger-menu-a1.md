# Test Summary: Hamburger Menu, Amendment A1 (global `M` shortcut)

**Date:** 2026-11-28
**Tree:** uncommitted A1 working tree on `main` at `6fd91e0`
**Role:** QE Test Runner
**Status: exit criteria met under the V4 coverage waiver. No bugs found; no bug report opened.**

## 1. Full-suite runs

Consecutive, separate `npm test` runs; no other test work ran at the same time. The
`js`/`css`/`index.html` diff hash was the same early in run 1 and after run 3.

| Run | Passing | Failing | Pending | Exit | Duration |
|---|---|---|---|---|---|
| 1 | 3005 | 0 | 8 | 0 | 8 m 22 s |
| 2 | 3005 | 0 | 8 | 0 | 8 m 39 s |
| 3 | 3005 | 0 | 8 | 0 | 9 m 07 s |

HEAD gives 2965 / 0 / 8 (two runs, §5), so A1 adds 40 passing tests and no pending ones.
No run printed an error line. All hard performance bounds held.

**Pending tests.** The runner prints only a count, so the names come from three extra full
runs of scratch copies (A1 once, HEAD twice) with a `pending` listener added. All three
gave the same eight. They are run-time `this.skip()` calls, so the names in runs 1–3 are
inferred from the equal count, not observed.

| Suite | Pending |
|---|---|
| game-flows | GF3, GF4, GF5 |
| a11y | A14 |
| coach | CT-S2, CT-R3, CT-PR1, CT-CA4 |

## 2. Coverage

Target met: 17/17 changed-line arms in `menu.js`, 1/1 in `dialog.js`, 2/2 in `main.js`;
`menu.js` is 141/141 file-wide. Detail and pre-existing gaps:
`coverage-hamburger-menu-a1.md`.

## 3. Trusted-input checks (tspec §3.4)

Playwright `page.keyboard` / `page.mouse`, own server on port 3012. Bundled Chromium 147
and system Chrome 158 (headless).

| Check | Chromium 1280×1000 | Chromium 390×800, 720×900 | Chrome 1280×1000 | Firefox 160 |
|---|---|---|---|---|
| HMT1 | Pass | Pass | Pass | Pass |
| HMT2 | Pass | Pass | Pass | Pass |
| HMT3 | Pass | Pass | Pass | Pass |
| HMT4 | Pass | Pass | Pass | Pass |
| HMT5 | Pass | Pass | Pass | Pass |
| HMT6 | Pass | Pass | Pass | Pass |
| HMT7 | Pass | Pass | Pass | Pass |
| HMT8 | Pass | Pass | Pass | Pass |
| HMT9 | Pass | Pass | Pass | Pass, without the `?dev=0` step |
| HMT10 | Pass | Pass | Pass | Not run (CDP only) |

Assertions: 48/48 at 1280×1000 in each of Chromium and Chrome, 54/54 at each narrow size,
18/18 in Firefox. Firefox is the installed snap, driven headless by its bundled geckodriver
with a temporary profile, because Playwright cannot drive a stock Firefox.

**Narrow (≤ 720px).** M opens on Statistics…; the menu is inside the viewport with no
horizontal overflow; Left-handed is hidden and skipped by ArrowUp; Escape returns to the
menu button; on a scrolled page the item is scrolled into view.

**Control.** The same script against HEAD fails the positive checks in HMT1–3 and 5–10. It
says nothing about the ignore guards (HEAD has no M); those rest on the Test Writer's
guard-deletion runs.

## 4. Performance

M (trusted key's event timestamp) to focus on `#mi-stats`, and to just after the next
frame. 40 presses each; budget 1 s.

| Condition | Focused: median / p95 / max (ms) | After frame: median / p95 / max (ms) |
|---|---|---|
| Desktop | 1.6 / 3.0 / 5.9 | 12.1 / 14.4 / 21.4 |
| 390×800 | 1.6 / 3.0 / 7.3 | 10.6 / 20.3 / 24.0 |
| Desktop, 6× CPU throttle | 10.0 / 20.1 / 58.1 | 25.2 / 35.0 / 78.2 |
| Desktop, after requesting Diabolical | 1.9 / 4.1 / 7.7 | 12.8 / 22.2 / 23.4 |
| Desktop, `?dev=1` | 1.6 / 3.1 / 11.2 | 12.4 / 20.0 / 27.6 |

The Diabolical row did not record whether generation was still running. A separate run
that did: 40 of 40 presses while generating, focused at median 2.0, max 7.2 ms.

## 5. PERF-D4 longest comparison slice: A1 not involved

HEAD against A1, longest slice in ms (soft expectation < 100).

| Setting | HEAD | A1 |
|---|---|---|
| PERF-D4 alone, 10 each, interleaved | median 149.7, mean 154.8, range 135.2–212.2 | median 151.2, mean 152.9, range 137.2–178.0 |
| Within the full suite | 193.8, 225.8 | 200.1, 209.4, 159.7, 181.5 |

HEAD misses the expectation in every sample, and the two distributions overlap. A1 touches
none of the replay code. The value also rises within the full suite, in both trees. The hard
bound (digit entry < 1 s) held throughout: at most 13.3 ms, on HEAD. PERF-D2 misses its soft
150 ms the same way: HEAD 153.9 and 200.7; A1 158.4, 166.6, 152.2 and 188.9.

The machine was a desktop session with no other test work, load average 1.2–2.4 during the
alone samples, so absolute values are noisy. The 169 ms the Implementor saw is normal.

## 6. Tests and tspec

No test was changed. Tspec §4.13 now lists `TEXTAREA` on its own row, covered by MN127 only.
Accepted: MN129 does not assert `defaultPrevented` for `p`/`c`; its §2.1 row does not say so.

## 7. Not verified

- WebKit: not installed. HMT10 in Firefox.
- A real screen reader, including browse mode (tspec §5 item 15); only the accessibility
  tree was read.
- macOS and Windows; a physical Caps Lock or AltGr key. Caps Lock was `M` without Shift.
- Headed Firefox type-to-find. `preventDefault` was observed on the opening press.
- The arrow/Home-then-M race (aspec §18) is deferred and was not retested.

## 8. Exit criteria

| Criterion | Status |
|---|---|
| All tests pass (3 consecutive runs) | Met |
| 100% branch coverage of new and changed code | Met |
| No open bug reports | Met |
| Performance | Met |
| Trusted-input checks HMT1–HMT10 | Met |

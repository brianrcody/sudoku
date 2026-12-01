# Review: Hamburger Menu, Amendment A2 (Letter shortcuts setting) — v4

**Status: COMPLETE; signed off, no blockers. Delta rechecked 2026-11-29 (§7): sign-off holds**
**Reviewer:** Reviewer subagent, two sessions. §§1–3 are session 1 except where marked (S2); §§4–6 are session 2 (S2)
**Date:** 2026-11-29
**Scope:** the uncommitted A2 working tree on `main` at 66a7de8 (`git diff` plus untracked
`js/ui/letterShortcuts.js`, `js/tests/unit/ui-letterShortcuts.test.js`).
**Authority:** rspec-008 §5 (R16–R20). No mockup and the digits gap are accepted Product
Director decisions, not blockers.
**Verdict:** matches fspec-008, vspec-008 and aspec-hamburger-menu. Observation 1, the one
departure found earlier, is fixed. §§1–6 are history from before the Quick keys rename; §7 is current.

`$S` = `/tmp/claude-1001/-home-brc-Documents-websites-sudoku2/bb25f45f-6b6b-4343-bf48-6af1b5a834be/scratchpad`
(session 1; gone, its scripts cannot be rerun). `$T` =
`/tmp/claude-1001/-home-brc-Documents-websites-sudoku2/5aa6dac8-101f-4942-856e-df7c878cf44c/scratchpad/rev2`
(S2). "Probe" = real key, mouse or tap input in headless Chromium.

## 1. Checked so far

| Item | Verdict and basis |
|---|---|
| R16 on by default, unrecognized means on, persists | Pass. Code read; ULS1–ULS7, HMI36; probe reload. Cookie `sudoku.letterShortcuts`, path `/`, Lax |
| R16 menu stays open, immediate, announced | Pass. Probe: Space on the item, announcement text exact, focus stays; a held Enter toggles once |
| R17 shown at every width, after Left-handed | Pass. Probe tap at 320×568, 390×800, 640×360, 720×800, 721×800, 800×400: toggles, menu open, focus on item, no horizontal overflow |
| R18 `P`, `C`, `M` off, unprevented | Pass. Probe: plain, upper case, Shift, with focus on a cell; not prevented. Body and menu button by HMI35 (synthetic) |
| R18 buttons unaffected | Pass. Probe: Enter on Pen/Pencil, Coach, menu button |
| R19 attribute absent while off, restored on | Pass after mount. See observation 1 for the time before mount |
| R20 digits, arrow, Home, Backspace, Delete, Ctrl+Z, Escape (menu, dialog), type-ahead `m M c p l` | Pass, probe while off. Cmd+Z: UK26 only (synthetic) |
| Startup order (`main.js`) | Pass. `initLetterShortcuts()` runs before any key listener exists. Probe: `m c p` pressed throughout load with a saved off, 0 ms and 300 ms per script: nothing acted, nothing prevented |
| Left-handed look, wide | Pass. `#mi-hand` outerHTML, rect and all computed styles except origin, perspective and logical-size properties (sorted) equal HEAD: 5 themes × both hands, 1280px |
| Left-handed narrow hiding | Pass. `display: none` at 390px, 5 themes × both hands, outerHTML equal to HEAD; absent from the AX tree; narrowing with it focused moves focus to Letter shortcuts, menu open |
| Group accessibility | Pass. AX tree: one "Settings" group at 1280 and 390; both checkboxes wide, only Letter shortcuts narrow |
| Code vs aspec §4.13, §4.2, §4.5, §4.9, §4.10, §4.12, §8 | Pass, by reading |
| CSS vs vspec §4.1, §4.6, §10 | Pass, by reading; Letter shortcuts appearance itself not viewed (§4 item 3) |
| Cookies blocked | Pass. Probe: off holds for the session, no page error |
| Dev mode (`?dev=1`), saved off | Pass for `M` and the attribute only |
| Dialog open while off | Pass. Probe: `m` ignored, Escape closes |
| Test weakening (R16/R17 edits) | None found reading the diff. MN45's "no match" case is still held by MN46; MN8, MN34, HMI3 still prove Left-handed is skipped |
| Test leakage | None found by reading. `setup.js` clears cookies before each test; unit suites that set the module variable reset it in `afterEach`; app frames have their own module state |
| Old selectors in code, CSS, tests, scripts | None left (grep `mi-hand-section`); docs: observation 2 |
| Docs outside A2 scope | None found reading all doc diffs; tspec status line also corrects A1 to "implemented (0090c48)" |

## 2. Findings

**Blockers:** none.

**Non-blocking observations** (1 rated by S2; 2–5 from session 1, rechecked by S2; 6–9 S2)

1. **`aria-keyshortcuts` is present before mount with a saved off.** fspec-008:375 says absent
   "including from startup"; `index.html:48` is static and `menu.js` `_syncChecked` removes it
   at mount. S2 reproduction, saved off: present from 82 to 566 ms (no added delay, machine busy
   with another run) and from 30 to 1938 ms (300 ms per script). The AX tree exposes `M` in that
   window. Pressing `m` and clicking the button then do nothing.
   **Non-blocking**, because: after mount the attribute is right in every case (R19's outcome);
   aspec §3.2 and §4.10, which the code follows exactly, define startup as `mount`; before mount
   `M` does nothing with the setting on either, so the window is the same inert-button state A1
   already ships, not a setting being ignored; it corrects itself; no key can act. It is still a
   literal departure from fspec-008 §5.7 and R19 for that window, and a screen reader that
   reaches the button then can announce `M`.
   - *Change code:* drop the attribute from `index.html`; `menu.js` already sets it at mount.
     Closes the gap. One-line change, but HMI25 asserts it in the served source and must change,
     the `ui-menu` rig should drop it (else MN140's on case cannot fail), and aspec §2, §3.2, §13.3
     and tspec HMI25, §1.2 and §4.13 need edits. With the setting on, the key is advertised only
     from mount, which is when it starts working.
   - *Change spec:* reword fspec-008:375 and :164 to "from the time the menu is mounted" (and R19,
     if it is to be read strictly). No code or test change; the window stays.
2. **Stale `.mi-hand-section`** at `aspec-hamburger-menu.md:1105` (§14, current guidance).
   1038 and 1044 are superseded by 1079; 249 and 950 are deliberate "was" notes.
3. **Broken table** at `tspec-hamburger-menu.md:671`: a blank line cuts the A2 rows off.
4. **`v3-to-v4-technical-overview.md:300`** lists new persisted keys without
   `sudoku.letterShortcuts`.
5. **`fspec-008`** wording names only Theme and Left-handed: the §4.5 rationale (:241) and the §11
   rows on a selected cell and on a coach session. Same behavior applies to Letter shortcuts.
6. **`tspec-hamburger-menu.md:165` (MN30)** still says `ArrowDown` ×8, items 2–9. The test walks
   all ten. aspec §13.4 lists MN30 as changed; the tspec amendment note does not.
7. **`aspec-hamburger-menu.md` §12 (A2)** says no dev tool presses these keys.
   `scripts/visual-smoke.js:111` presses `c`. No impact: it starts with the default (on).
8. **`aspec-hamburger-menu.md` §4.3** module state omits `_lettersItem`.
9. **Two open tabs** keep separate settings until reload. S2 probe: tab B stayed on after A saved
   off; correct after reload. Left-handed behaved the same (R16 says to follow its pattern).

**Session 1 suspicions, resolved (S2).** (1) The tspec:18–19 list names edited tests. The HMI18,
SYS7, SYS8, SYS10 and SHR35 rows state nothing A2 changed, so they need no edit. (2) Observation 9.

**Open with the Product Director, not assessed:** the two announcement strings; an on-screen hint.

## 3. What was run

| Command | Result |
|---|---|
| `node $S/run.mjs ui-menu,ui-keyboard,ui-letterShortcuts,arch,ui-handedness,ui-requestFocus` | 273 passed, 0 failed, 0 pending |
| `node $S/run.mjs menu,sharing,ui-letterShortcuts` | 94 passed, 0 failed, 0 pending |
| `node $S/run.mjs system,coach,a11y,persistence` | 96 passed, 0 failed, 5 pending: A14, CT-S2, CT-R3, CT-PR1, CT-CA4. A2's diff adds no skip; not run at HEAD to compare |
| `node $S/mut.mjs` (author's script, read first; mutates served responses, no repo writes) | Stopped by the pause. Control 181/0. 16 of 17 mutants ran, all killed: the three gates and their after-`preventDefault` forms, attribute removal and restore, sync at mount and after toggle, init removed, `=== 'on'`, cookie not saved, both CSS mutants, `_visibleItems` keeps hand. Last mutant ("drops letters") not run; done in S2 below |
| `node $S/rev/probe.mjs` | Every check passed except 5 "hand parity" mismatches, caused by the probe (unsorted custom-property order). Its dialog check did not trigger |
| `node $S/rev/parity.mjs` | First run mismatched, custom-property order only; after sorting, 20/20 |
| `node $S/rev/dlg.mjs` | 3/3. Its "select keeps key" check proves nothing about A2 (HEAD behaves the same) |

**S2 runs**

`$T/run.mjs` serves the repo, filters `setup.html` by Playwright routing, and mutates only served responses.

| Command | Result |
|---|---|
| `run.mjs ui-menu,menu` (control) | 211 passed, 0 failed, 0 pending |
| Same, `_visibleItems` drops `_lettersItem` at all widths | 193 passed, 18 failed (killed): MN8, MN14, MN15, MN30, MN32–MN34, MN37, MN45, MN110, MN113, MN114, MN134, MN143, MN145, HMI3, HMI4, HMI35. Supersedes "not run" in the `mut.mjs` row |
| Same, narrow only | 204 passed, 7 failed (killed): MN8, MN15, MN34, MN45, MN110, HMI3, HMI4 |
| `run.mjs ui-menu,ui-keyboard,ui-letterShortcuts,ui-requestFocus,arch,menu,sharing,system,coach,coach/session` with V8 coverage | 453 passed, 0 failed, 4 pending: CT-S2, CT-R3, CT-PR1, CT-CA4. Not run at HEAD to compare; A2's diff adds no skip |
| `run.mjs devmode,debug` | 148 passed, 0 failed, 0 pending |
| `$T/probe.mjs` (observation 1; HMT11–HMT16; appearance) | 49 passed, 5 failed. The 5 are hover-parity mismatches caused by probe order: the Left-handed hover ran before any key press, so `:focus-visible` differed. `$T/hover.mjs`, fresh page and mouse only: equal in 5/5 themes, off and on |
| `$T/tabs.mjs` | Observation 9 |

Servers and browsers stopped (S2).

## 4. Session 1's remaining items, closed (S2)

| # | Result and basis |
|---|---|
| 1 Tree unchanged | Yes. HEAD 66a7de8, nothing staged, no A2 file newer than 11:32 except this report. Checked again at the end: see §6 |
| 2 Observation 1 | Non-blocking; §2 |
| 3 Appearance | Pass. Screenshots viewed, 5 themes × 1280 and 390px × on and off × rest, hover, keyboard focus (60, cropped to the switch items; two more viewed whole). Computed styles of item, label, track and thumb equal Left-handed's at 1280px (label and track geometry from text length excluded). At 640×360 and 800×400 `End` scrolls the item fully into the panel; no horizontal overflow |
| 4 Last mutant | Killed, §3. HMI4 is among the failures as predicted |
| 5 Dev mode, debug | Pass, §3 |
| 6 Branch coverage | Subset of 10 files only, so a lower bound. `letterShortcuts.js` 100%, `menu.js` 100%, `keyboard.js` 89.39%, `coach.js` 86.73%, `main.js` 88.23% (c8). No uncovered range touches a line A2 added or changed, so the A2 target (100% of new and changed branches) is met. The rest is older code, not measured under the full suite |
| 7 tspec trace | Every A2 row of §2.1 (incl. N), §2.11, §2.12, §2.13, §3.1, §3.2, CT-KB4 and §4.14 read against the test's assertions: each asserts what its row says, except MN30's stale row (observation 6). HMT11–HMT16 run with trusted input: all pass, including the AX tree (`keyshortcuts` `M` on, absent off, restored, and after reload both ways) |
| 8 Full spec read | fspec-008, vspec-008, aspec-hamburger-menu incl. §14, §17, §18 read whole: no contradiction in behavior. Observations 2, 5, 7, 8 |
| 9 aspec-overview | Read whole: A2 tree, sequence and index entries correct |
| 10 Suspicions | Resolved, §2 |

## 5. Not checked

- The full suite (held for the Product Director's go-ahead): so no whole-suite coverage figure,
  and nothing on files outside §3.
- Any browser but headless Chromium; a real screen reader or speech input; a touch device (session 1
  tapped in emulation); Cmd+Z with real input (UK26 only).
- `file://` loading. A11y and persistence integration files: session 1's run only.

## 6. Sign-off

The A2 implementation matches fspec-008 (§5.7 and the A2 edits), vspec-008 (§4.1, §4.6, §10) and
aspec-hamburger-menu (§4.13 and the A2 edits), and meets rspec-008 R16–R20, with observation 1
recorded as a non-blocking load-time departure. **Signed off; no open blockers.** Observations 1–9
are non-blocking. Full suite and Product Director UX approval remain outstanding and are outside this
sign-off.

End-of-review check: only this report changed; nothing staged.

## 7. Delta recheck (S3, 2026-11-29)

HEAD 66a7de8, nothing staged. Scope: observations 2–8 doc fixes, the "Quick keys" rename, removal
of the static `aria-keyshortcuts`, and the two new `docs/misc` files. Announcement wording not
assessed (with the Product Director).

**Result: sign-off holds. No blockers.**

| Item | Verdict and basis |
|---|---|
| Observation 1 (code option) | Fixed. Probe, saved none, `on` and `off`, 0 and 300 ms per script: absent from the first parse; set to `M` at mount when on (465–1928 ms, with all ten items present); never present when off. AX tree agrees before and after mount. fspec-008:376 and R19 now hold literally |
| Observations 2–8 | All fixed. Observation 9 left alone (decision) |
| Rename | Old name left only in rspec R16, aspec §4.13 and this report. No broken grammar found in the diff. "Single-letter shortcuts" remains as a description, correctly. Internal names unchanged as aspec §4.13 says. Code, tests and fspec §10 agree on both strings |
| Type-ahead | Pass: MN45 back to its pre-A2 form (not in the diff); MN143 both cases assert `preventDefault`; real `q` and `l` in the probe. fspec §5.7 and tspec agree |
| Test strength | No weakening. HMI25 asserts absence in the source and exactly one carrier after mount. MN140's off case cannot fail on removal now, but MN139 and HMI35 do |
| tspec §4.14 and §4.13 (A2 row) | True. 15 of 15 mutants killed by at least every test the row names; table below |
| New coverage report | Claims match `cov.txt`, `lcov.info`, `full.log` and the diff's line numbers: no zero-hit branch on an A2 line. A1 figures match `coverage-hamburger-menu-a1.md`. Not checkable: "tree unchanged" (no repo file but that report is newer than the run's log) |
| Screen-reader guide | Strings, names, roles, focus and item order match specs and code, except findings 10–11. Orca keys sampled against installed 50.3 source (`A`, `A` twice, `Shift+D`, `\`, `C`, `M`, mnemonic handling): correct |

**Non-blocking findings**

10. `screen-reader-verification.md:86` (A9) expects `P` to announce the mode. The `P` key announces
    nothing (probe; fspec-008 §13 D5, `numpad.js:95`): only the Pen/Pencil button says
    "Mode: …". As written the check records a false defect.
11. `screen-reader-verification.md:84` (A7) says a digit, Backspace and `Ctrl+Z` on a cell "are announced
    as usual". By keyboard the app announces none of them (probe; the strings are on the number
    pad buttons). Only the arrow's focus move, and any change to the focused cell's name, can be spoken.
12. `aspec-hamburger-menu.md:20–21`: the amendment note's section list omits §4.3 and §14, both now
    edited for A2; the §4.3 edit carries no **(A2)** mark.
13. `fspec-008:164–165` and `:573–574` say the button declares `M` unless quick keys are off. With them
    on it is absent until mount. Intended (aspec §3.2); a clause would make fspec exact.

| Mutant (served responses only; `rev3/mut.mjs`, grep-limited, control 182 passed, 0 failed, 0 pending) | Failed |
|---|---|
| Attribute removal dropped | MN139 HMI35 |
| Attribute setting dropped | MN139 MN140 HMI25 HMI35 HMI36 |
| `_syncChecked` at mount dropped | MN140 HMI25 HMI36 |
| Attribute back in `index.html` | HMI25 |
| `initLetterShortcuts()` dropped | HMI36 |
| `!== 'off'` → `=== 'on'` | ULS1 ULS3 HMI25 HMI35 HMI36 CT-KB1 CT-KB2 CT-KB4 |
| CSS hides `#mi-letters` when narrow | HMI3 HMI4 HMI37 |
| `_visibleItems` drops it when narrow | MN8 MN15 MN34 MN110 MN143 HMI3 HMI4 |
| `_visibleItems` keeps `#mi-hand` | MN8 MN34 MN45 HMI3 |
| Gate dropped, or after `preventDefault`: menu | MN141 MN144 HMI35 HMI36 (both) |
| Same: keyboard | UK25 HMI35 (both) |
| Same: coach | CT-KB4 HMI35 (both) |

Other runs: `subset.mjs ui-menu,ui-keyboard,ui-letterShortcuts,arch,menu` 304 passed, 0 failed,
0 pending; `rev3/probe.mjs`.

Not checked: full suite (Orchestrator's figures not repeated, only their logs read); `system`, `sharing`
and unfiltered `coach` runs; appearance after the rename; a real screen reader; the rest of §5's list.

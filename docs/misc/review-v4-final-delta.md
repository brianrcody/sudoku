# Review: V4 final delta (post-sign-off bug fixes)

**Date:** 2026-12-18
**Scope:** the four application-code commits after the V4 sign-off record (`0536832`):
`f1c21a1`, `c258759`, `d72cf30`, `20c1a96`. Every earlier V4 commit is covered by the
records in `SignOffV4.md` §Review.

**Range check.** `git diff 0536832..HEAD -- js css index.html` touches only files changed
by these four commits. The other commits in the range (`0418819`, `f88ea9b`, `038cf0a`,
`d8f2c7c`, `51ff653`) change `docs/misc/` only. Nothing outside scope.

**Specs checked:** aspec-overview, aspec-ui, aspec-hamburger-menu, aspec-left-hand,
aspec-undo; fspec-001, fspec-004, fspec-008; vspec-001, vspec-004, vspec-008.

## Verdict

**Not signed off: one blocker.** It is small and local to `c258759`; the other three
commits are clean.

| Commit | Change | Specs updated in the commit | Verdict |
|---|---|---|---|
| `f1c21a1` | Breakpoint 720 → 780px; divider hangs off the second tool group | vspec-004/005/006/007/008, aspec-hamburger-menu, aspec-left-hand, aspec-puzzle-sharing, tspec | Pass (doc-sync items O1, O2) |
| `c258759` | Grid roving tabindex; menu button owns Left/Right; `<select>` keeps arrows | fspec-001, fspec-008, aspec-ui, aspec-hamburger-menu, vspec-001 §10.2 | **Blocker 1** |
| `d72cf30` | Keyboard-pressed New Puzzle keeps focus on New Puzzle at load | fspec-008 §3.4/§8.1, aspec-hamburger-menu §6, tspec | Pass |
| `20c1a96` | Ctrl/Cmd+Z undoes while a button has focus | fspec-001 §9.7, aspec-undo | Pass (O3) |

## Blockers

### 1. Menu button swallows Alt+Left / Alt+Right (`c258759`, `js/ui/menu.js` `_onButtonKeydown`)

- **Spec:** fspec-001 §5.2: "Shortcuts ignore any key held with Ctrl, Cmd or Alt, which
  stays with the browser or OS (Ctrl+P prints, Alt+Left goes back)." aspec-ui §11 and
  fspec-008 §9.2 restate the modifier rule.
- **Required:** with focus on the menu button, Alt+Left / Alt+Right go to the browser
  (history back / forward).
- **Actual:** the new `ArrowLeft`/`ArrowRight` branch calls `preventDefault()` and
  `stopPropagation()` without checking modifiers. Before this commit the key bubbled to
  `keyboard.js`, which returns early on `altKey`, so Back worked. Now Chrome and Firefox
  cancel the navigation. The open menu (`_onMenuKeydown`) does not `preventDefault`
  Left/Right, so the open and closed states also behave differently.
- **Fix:** guard the branch with `!e.altKey && !e.ctrlKey && !e.metaKey`, or let any
  modified key through, so it bubbles to `keyboard.js`, which ignores it. Add a modifier
  case to MN146. ArrowUp/ArrowDown on the button have the same gap, but that predates
  this commit and is out of scope; it can share the fix.

## Non-blocking observations

**O1 — vspec-001 §8 is stale (doc-sync).** §8.1/§8.2 still say `> 720px` and
`max-width: 720px` (and the old flex-row layout, which vspec-004/008 superseded before
this delta). Behavior follows vspec-008 §1 and vspec-004 §3, both now 780px. Add a
superseded note or update the values.

**O2 — vspec-008 §12.3 is stale (doc-sync).** The "Add" row still lists
`.numpad-tools::before`. The rule is now `.tool-group + .tool-group::before`, as the
updated §6.2 code block shows.

**O3 — Duplicate test ID UK27.** `ui-keyboard.test.js` uses UK27 twice: the `<select>`
arrow test from `c258759` and the Ctrl+Z button/text-control test from `20c1a96`. The
commit messages cite both. Renumber one (UK28) and correct the tspec reference.

**O4 — `detail === 0` also matches synthetic activation.** `d72cf30` treats any click
with `detail === 0` as a keyboard press, so script `el.click()` and some assistive-tech
default actions also keep focus on New Puzzle. For an AT user, staying on the activated
control is reasonable. Recorded here so it isn't a surprise later; no change needed.

**O5 — Arrow-ownership rule otherwise intact.** All four arrows belong to the menu
button (closed or open) and to the open menu. A focused `<select>` keeps its arrows
whether or not a cell is selected. Text fields are unchanged. Number-pad buttons still
pass arrows to the grid (fspec-008 §7.2). Roving tabindex updates on every render: all
81 cells go through `_updateCell`. Focusing r1c1 with nothing selected dispatches
`SELECT_CELL` through the existing focus handler, which fits fspec-001 §14.1. The grid
container at `tabindex="-1"` still takes script focus for Reset and pointer New Puzzle
loads.

**O6 — Ctrl+Z cannot fire twice or leak.** `keyboard.js` is the only key handler that
dispatches `UNDO`. The confirmation dialog (`dialog.js`), Statistics (`stats.js`) and
the open menu stop propagation, so Ctrl+Z cannot reach the board through them. A
keyboard Ctrl+Z on the focused number-pad Undo button dispatches once, with no
synthesized click. Ctrl+Z now also works on focused non-text dev-panel elements. Before
this commit only buttons were excluded, so non-button elements already undid; this is
consistent.

**O7 — Breakpoint consumers consistent.** Every `max-width` breakpoint in `base.css`,
`grid.css` and `menu.css`, plus `NARROW_QUERY`, reads 780px. The left-hand column swap
(`html[data-hand="left"]`) sits inside the wide query, so it follows automatically. The
boundary tests (HMI2, HMI3, HMI37, sharing width sweep, MN7) moved to 780/781.

**O8 — Test coverage of the new branches.** The new branches are exercised:
roving tabindex (UG21, all three cases); menu Left/Right, open and closed (MN146);
`<select>` arrows with and without a selection (UK27a); `byKeyboard` in the focus
policy (RQF33–37) and end to end, with and without the progress-loss confirmation
(HMI9K, HMI10K); pointer path (HMI9/HMI10 now use `detail: 1`); Ctrl+Z on button vs.
input/textarea/select (UK27b, GF18). Gap: no test for a keyboard press followed by an
accepted honest fallback (fspec-008 §3.4 last sentence). The code path is the same
`onOutcome` closure, so the risk is low.

## Disposition (Orchestrator, 2026-12-18)

Applied on the working tree; the Product Director approved the fix. Under the standing
rule that bug fixes need no Reviewer pass, the Orchestrator checked it rather than
running a second review.

- **Blocker 1: fixed.** `_onButtonKeydown` returns early for arrow keys held with
  Alt, Ctrl or Cmd, which covers Left/Right (this commit) and Up/Down (older). The
  report's claim that the open menu leaves these keys alone was wrong: `_onMenuKeydown`
  also cancelled Left/Right unconditionally, which the Product Director found in hands-on
  testing. It now has the same guard (keys still don't reach the game). Enter and
  Space are deliberately not exempt: a modified press could still synthesize a native
  click, which is the path the existing keydown handling avoids. `keyboard.js` and
  `coach.js` already ignore modified arrows, so nothing downstream acts on them. New tests
  MN147 (button) and MN148 (open menu).
- **O1:** vspec-001 §8 now carries a note that §8.1–§8.2 are superseded by vspec-004 §3
  and vspec-008 §2.
- **O2:** vspec-008 §12.3 now names `.tool-group + .tool-group::before`.
- **O3:** the Ctrl+Z test is renumbered UK28. No tspec cited UK27.
- **O4, O8 gap:** accepted, no change.

Final run with the fix: 3064 passing, 0 failing, 8 pending.

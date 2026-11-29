# Review: Hamburger Menu, Amendment A1 (global `M` shortcut) — v3

**Reviewer:** Reviewer subagent
**Date:** 2026-11-28
**Scope:** the uncommitted A1 change: `js/ui/menu.js`, `js/ui/dialog.js`, `js/main.js`,
`index.html`, `README.md`, `aspec-ui.md` §11, the `fspec-001` §5.2 row, and the rig change in
`ui-menu.test.js`. Earlier reviews (v1, v2) stand for everything else. New test cases were not
reviewed and no tests were run.
**Verdict:** **Signed off.** No blockers. Observation 1 needs a decision; it does not hold up QE.

## 1. Blockers

None.

## 2. Fidelity

**aspec.** `_onShortcut`, `FORM_TAGS`, listener placement, the type-ahead repeat guard,
`dialog.isOpen`, the `modalOpen` hook, imports and mount order match §4.7, §4.12, §7.6 and §8
verbatim. No file outside the A1 list changed. `main.js` is the only production caller of
`menu.mount`; `makeMenuRig` is the only test caller. Both pass `modalOpen`.

**vspec.** A1 is visually neutral: no CSS change, no CSS or JS reads `aria-keyshortcuts`, and
the vspec does not mention shortcuts. By reading; no pixel comparison.

**fspec §9.2**, real key presses in headless Chromium against `index.html`:

| Row | Result |
|---|---|
| Closed; focus on body, cell, New Puzzle, number pad | Opens on Statistics…, `aria-expanded="true"`. Pass |
| Closed menu button | Opens. Pass |
| Form control: Difficulty selector, read-only share field, dev textarea / input / select | Menu stays closed; control keeps the key. Pass |
| Menu item focused | Minimalist → Mountain → wraps; stays open. Pass |
| Confirmation open: Cancel, Confirm, body | Ignored, not prevented. Pass |
| Statistics open: Close, body | Ignored. Pass |
| Ctrl, Meta, Alt, Ctrl+Alt, Ctrl+Shift | Nothing. Ctrl+M checked not prevented. Pass |
| Auto-repeat | Held M stays on Statistics…; a repeat after Escape does not reopen. Pass |
| Shift+M, uppercase `M` | Opens. Pass |
| Before first puzzle (desktop, 390px), generating, won | Opens; Share disabled with no puzzle; stays open through a New Puzzle load. Pass |
| Selection kept; Escape returns to the menu button | Pass |

**fspec §11:** right-click then M refocuses Statistics…, menu stays open (pass); coach session
serialization identical before and after, survives Escape (pass); a replace confirmation closes an
M-opened menu, ignores M, and returns focus to the menu button (pass). Browse mode is screen
reader behavior and was not tested; the attribute is present.

**Other probes:** Enter on Confirm racing M; synchronous dialog open → M → close → M; keydown
targets `document`, `documentElement`, a text node, and a keydown with no `key` (no error);
page scrolled on a 400px-high viewport (item scrolled into view). No page errors in any run.

**Mount timing (by reading).** Step 7 through `mountMenu` is one synchronous block, and the
listener is registered last, so M can never run before both dialogs are mounted. Before that
it does nothing, as the button does.

## 3. Non-blocking observations

1. **M within about 10 ms of an arrow key or Home is lost.** `grid.js` `_handleCellKeydown`
   and `keyboard.js` (Home, arrows on the grid container) focus the cell in a
   `requestAnimationFrame`. If M lands before that frame, the menu opens, the late focus moves
   to the cell, and the `focusin` closer shuts it. Reproduced: ArrowDown then M lost 14/20 at
   0 ms delay, 7/20 at 5 ms, 1/20 at 10 ms, 0/20 from 15 ms. Main-thread jank widens the window. The end
   state is consistent (menu closed, focus on the selected cell) and a second M works, but it
   contradicts "M opens from anywhere" and neither spec anticipates it. A1 exposes it: before,
   opening by key needed focus on the button. Possible fix, outside the A1 file list: focus the
   cell synchronously after the dispatch, or skip the late focus if focus has since moved.
   **Tests must let a frame pass between an arrow or Home and M.**
2. **M in the win frame.** Between the winning move and the banner's frame, M opens the menu
   and the banner's focus on New Puzzle then closes it. Same mechanism as 1, same window;
   the result matches the fspec §11 win row. M afterwards opens normally and stays open.
   Covered by the aspec §14 note.
3. **Difficulty-path load closes an M-opened menu.** Reproduced. It follows fspec §3.4 and N1
   (Product Director kept it), but the §11 row "Menu open when a puzzle finishes generating"
   says the menu stays open without exempting Difficulty requests. Wording only; predates A1.
4. **Leftover spec wording.** aspec §10 "a dialog's backdrop covers the header, so the menu
   cannot open over one" and fspec §11 "Not possible: the dialog is modal" conflict with aspec
   §18 (Shift+Tab from body, then Enter on the button). fspec §6.2 "the page behind it is inert"
   is the wording O5 corrected elsewhere. Predates A1.
5. **Select type-ahead.** A real M in the Difficulty selector picks Medium and starts a new
   puzzle. Intended (aspec §14): the control keeps its key.
6. fspec-001 §5.2 has rationale paragraphs for P and C but none for M; it lives in fspec-008
   §9.2. Optional.

fspec-008, fspec-001 §5.2, the aspec, aspec-ui §11 and README are otherwise consistent on A1,
and O5–O9 are reflected in the fspec.

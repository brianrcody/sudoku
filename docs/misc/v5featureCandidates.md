# V5 Feature Candidates

Daily Puzzle was also deferred to V5; see `v4featureCandidates.md`.

---

## Screen Reader Improvements

Accepted as is for V4 by the Product Director (2026-11-30): a minimalist accessible
experience, worth scrutinizing and improving. Known so far, from the Product Director's
manual pass (guide: `screen-reader-verification.md`) and the A2 review:

- **The Quick keys announcements were not spoken.** Toggling the switch spoke only "Quick
  keys" and the new state, not the on or off string (fspec-008 §10). Cause not
  investigated: it is not known whether the app's live region update was missing or the
  screen reader dropped it. Other live-region announcements may be affected. On 2026-11-30 a conflicting
  `role="status"` (implies polite) was removed from the assertive `#sr-live`; whether that
  changes what is spoken has not been tested. The on
  string's wording is also to be revisited.
- **Other speech differs from the guide.** The individual differences were not recorded.
- **`P` is silent.** The key switches mode without an announcement; the Pen/Pencil button
  announces it (fspec-008 §13 D5).
- **Digits, Backspace and `Ctrl+Z` from the keyboard are silent.** The number pad buttons
  announce these actions.
- **Not tried:** NVDA, JAWS, VoiceOver, TalkBack.

---

## Pre-Generation Cache Refill

Deferred from V4 by the Product Director (2026-12-01). The cache refills only at boot, so later
puzzles generate cold. Direction: refill the current tier's entry after each one is consumed.
Figures and accepted limits: `debug-instrumentation-open-items.md` §4.4.

---

## Difficulty Selector: Replace With a Menu-Button Picker

Agreed as a V5 candidate by the Product Director (2026-12-11); the native selector stays for
V4. In Chrome and Edge on Windows and Linux, each arrow key on the closed `<select>` fires
`change`, so arrowing from Easy to Death March starts a puzzle at every level along the way.
`foreground.js` aborts each superseded request, so only the last one loads, and a puzzle in
progress is guarded by the confirmation dialog at the first press. Starting a puzzle on a
keyboard selection is still a change of context on input (WCAG 2.2 SC 3.2.2), and
accessibility is a hard requirement.

Direction: a menu-button picker ("Difficulty: Medium ▾") on the `menu.js` roving-focus
pattern. Arrows move between levels, Enter commits and starts the puzzle, Escape cancels; the
pointer flow stays one step. Considered and not preferred: the selector only chooses and New
Puzzle starts it (loses the one-step flow, changes fspec-001 §3.2); deferring native
`change` until Enter (browser-dependent). Goes through the pipeline: fspec amendment
(fspec-001 §3.2, §9.3; fspec-008 §3) and mockup.

---

## Custom Themes

Requested by the Product Director (2026-12-12). People can design their own themes by dropping
in their own CSS files, or something similar, and the page picks them up dynamically. Themes
also gain new capabilities, such as custom background images. This is both a feature and an
architectural refactoring to support a theme interface.

**Audience (2026-12-12).** Primarily the deployer, who builds and/or selects the themes a site
offers. Player-imported themes are not the intent.

**Current state.** A theme is not self-contained:

- Registration is in `THEME_CLASSES` (`config.js`), `DISPLAY_NAMES` (`themes.js`), a swatch
  rule in `menu.css` and the variable block in `themes.css`.
- Built-in themes also carry structural overrides (`body.theme-*` selectors) across `base.css`,
  `grid.css`, `controls.css`, `menu.css`, `stats.css` and `dev.css`. `aspec-themes.md` §1 says
  there are none, and its §4 extensibility steps are out of date.

**Open questions for requirements analysis:**

- **Discovery.** How the page finds the deployed themes. A static host cannot be listed from the
  page without a manifest or server support.
- **What is the theme contract?** Variables and declared assets only, or arbitrary CSS. Arbitrary
  CSS makes every class name and DOM structure a public interface.
- **Do the built-in themes move to the same interface?** Doing so would prove it is sufficient.
- **Accessibility.** What is guaranteed for a custom theme (contrast, focus visibility), and what
  is the fallback when a theme is broken or missing.

---

## Multi-Level Undo and Redo

Requested by the Product Director (2026-12-13). Replace the one-level undo with a full
undo/redo stack, so a player can step back through more than one move and forward again.

**Current state.** Undo is one level with no redo, by design (fspec-001 §9.7, `aspec-undo.md`
§1). `undoSnapshot` holds copies of `pen`, `pencil`, `hintsRemaining` and `attemptRecorded`
from before the last move; `UNDO` restores and clears it. It is session-only and never
persisted. Ctrl/Cmd+Shift+Z is deliberately left to the browser.

**Open questions for requirements analysis:**

- **Depth.** Unlimited for the life of the puzzle, or capped. A full snapshot is 243 bytes, so
  memory is not the constraint; diffs are an option if it ever is.
- **What is a step?** Today `PEN_ENTER`, `PENCIL_TOGGLE`, `ERASE` and `ERASE_ALL_PENCIL` each
  capture one step; no-ops capture nothing, and peer pencil marks auto-cleared by a pen entry
  belong to that entry's step. Decide whether coach-applied moves group differently.
- **Hints.** `HINT` is not undoable today, so `hintsRemaining` in the snapshot never changes
  (`aspec-undo.md` §4.7). Decide whether hints join the stack and, if so, whether undoing one
  refunds it.
- **Redo.** Keys (Ctrl/Cmd+Shift+Z, Ctrl+Y), a Redo button and its place in the number pad
  tool block, and the convention that a new move discards the redo branch.
- **Persistence.** Whether the stack survives a refresh (`sudoku.state.v1`) or stays
  session-only.
- **Win state.** Undo is blocked once the puzzle is won; confirm that still holds.
- **Statistics.** Whether deep undo affects `attemptRecorded` or the stats.
- **Screen reader.** Announcements for undo and redo from both buttons and keys (see Screen
  Reader Improvements above).
- **Dev tooling.** `sessionCodec.js`, `machine.js` and the recorder serialize `undoSnapshot`
  and need the new shape.

---

## Coach: Explain Placements Ruled Out by Earlier Eliminations

Agreed as a V5 candidate by the Product Director (2026-12-14). Not a regression, and the
suggested move is always correct; only the explanation is incomplete.

**Problem.** The analyzer intersects logical candidates with the player's pencil marks
(`analyzer.js` `analyze()`; trusting erasures is deliberate, `aspec-coach-analyzer.md`
§902-903, reaffirmed 2026-12-14). The two placement techniques still explain themselves only
through placed digits:

- **Hidden Single.** Arrows run from a placed *D* to each empty unit member it rules out. A
  member whose *D* was removed by an earlier elimination gets no arrow and looks like every
  other unit member. The text ("*D* can only go in one place in this row") does not account
  for it.
- **Naked Single.** Cause cells and arrows come from placed peers holding each missing digit.
  A digit removed from the target only by pencil marks has no cause, and the text ("all other
  digits appear in this cell's row, column, or box") is false.

Ranks 3 and up are not affected: their text is phrased in candidates, and `autoReveal` is
required, so the pencil marks on screen are the evidence.

**Direction.** Treat both techniques the same way. Give the cells (Hidden Single) or digits
(Naked Single) ruled out earlier a distinct visual role, and make the supporting text allow
for them (e.g. "…or were eliminated earlier"). Explaining *why* each was eliminated is out of
scope: why a pencil mark was removed is not recorded, and players may erase marks by hand.

**Pipeline.** fspec-002 amendment (visuals, text, screen reader announcement), mockup and
vspec style, CoachStep schema (new role; `aspec-coach-analyzer.md`, `aspec-coach-ui.md`),
tspec and tests.

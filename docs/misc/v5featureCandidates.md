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

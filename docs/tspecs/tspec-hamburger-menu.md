# Test Strategy — Hamburger Menu and Control Consolidation (V4)
**Date:** 2026-11-27 (amended 2026-11-28, 2026-11-29)
**Status:** Implemented (c077ddf); amendment A1 (2026-11-28) implemented (0090c48); amendment A2 (2026-11-29) implemented
**Author:** QE Strategist
**Inputs:** `aspec-hamburger-menu.md` (primary; O1–O4 accepted, §7.7 in scope),
`fspec-008-hamburger-menu.md`, `vspec-008-hamburger-menu.md`

> **Amendment A1 2026-11-28: global menu shortcut.** Test strategy for `M` opens the menu
> (aspec §4.12, fspec-008 §9.2; O5–O9 accepted, aspec §17). A1 changes are marked **(A1)**.
> New: MN120–MN136 (§2.1 M), UD18–UD21 (§2.7), HMI25–HMI34 (§3.1), HMS3 (§3.2) and the
> trusted-input checks HMT1–HMT10 (§3.4). Edited: MN60, HMI5. Coverage map: §4.1, §4.6,
> §4.10, §4.11, plus the §9.2 traceability and guard-deletion tables in §4.12–§4.13. Risks:
> §5 items 10–17.

> **Amendment A2 2026-11-29: Quick keys setting** (aspec §4.13, fspec-008 §5.7). Marked
> **(A2)**. New: MN138–MN145, ULS1–ULS7 (§2.13), UK25–UK26, CT-KB4, HMI35–HMI37, HMT11–HMT16,
> coverage and guard deletions in §4.14. Edited for the added last item (R16, R17): MN1, MN3,
> MN4, MN8, MN14, MN15, MN30–MN34, MN37, MN110, MN113, MN114, MN134, HMI3, HMI4, HMI18, HMI25,
> HMS1, HMS2, SYS7, SYS8, SYS10, SHR35. Target: 100% of new and changed branches.

---

## 1. Approach

**Coverage target (PD, 2026-11-27):** 100% branch coverage of every new and changed module
in this feature. Project-wide 100% stays waived for V4; nothing this feature adds or
touches may leave an uncovered branch.

| Scope | Files | Target |
|---|---|---|
| New | `js/ui/menu.js`, `js/ui/requestFocus.js` | 100% branch, file-wide |
| Reworked | `js/ui/stats.js`, `js/ui/share.js` | 100% branch, file-wide |
| Changed | `js/ui/themes.js`, `js/ui/handedness.js`, `js/ui/dialog.js`, `js/ui/keyboard.js`, `js/ui/controls.js`, `js/ui/numpad.js`, `js/game/foreground.js` | 100% branch on every added or edited branch; no regression of pre-existing arms |
| Changed (bootstrap) | `js/main.js` | Every added or edited branch and every new closure executed (§4.11); file-wide is not the target |

**(A1)** Same target. `js/ui/menu.js` stays at 100% branch, file-wide. `js/ui/dialog.js`
`isOpen` (no branch) and the `js/main.js` `modalOpen` closure (both operands) are executed.
`index.html` is outside c8's scope and is pinned by HMI25. Levels: unit tests cover every
branch of `_onShortcut` and the repeat guard. Integration covers the real `modalOpen`
wiring, the real state surfaces (selection, coach, boot, generation, win) and the static
markup. Trusted input covers only what a synthetic event cannot show: browser defaults,
real focus movement and real auto-repeat.

The feature is DOM, focus and CSS only (aspec §1). Every new module takes its
collaborators by injection — `menu.js` gets hooks and a `MediaQueryList`,
`requestFocus.js` gets target getters and a `doc` — so **unit tests carry the branch
coverage on their own** for every new and reworked module. Integration tests exist for
what unit tests cannot observe: real CSS (layout, the ≤780px hide, contrast, the grid
ring), the `main.js` wiring, the real bubble-phase game shortcut listeners, the real
`matchMedia`, and end-to-end focus flows through generation. Two system tests walk the
whole feature as a keyboard user and as a pointer user.

Conventions follow `tspec-left-hand.md` and `tspec-puzzle-sharing.md`: IDs are new per
file and continue existing ranges; integration tests use `createApp(src, { width, height })`
from `integration/_app.js`, select by ID, and **wait for `state.puzzle !== null`
(`waitForPuzzle`) before acting**. Keyboard input is synthetic `KeyboardEvent`s dispatched
on the focused element of the app frame, as A39/SHR tests do.

**Viewport rule.** Unless a test is about the narrow layout, every integration and system
test in this file uses a **1100×900** frame. At ≤780px the Left-handed item is hidden in
CSS *and* skipped by `menu.js` (`NARROW_QUERY`), so ArrowUp from the last item lands on
Mountain, not Left-handed (A2); a small or 1px frame silently changes what these tests exercise. Narrow tests
state their size explicitly (400×800, 780×800, 320×640).

### 1.1 New test files and prefixes

| File | Prefix | Level |
|---|---|---|
| `js/tests/unit/ui-menu.test.js` (new) | `MN` | Unit |
| `js/tests/unit/ui-requestFocus.test.js` (new) | `RQF` | Unit |
| `js/tests/unit/ui-letterShortcuts.test.js` (new, A2) | `ULS` | Unit |
| `js/tests/integration/menu.test.js` (new) | `HMI` | Integration |
| `js/tests/integration/system.test.js` (extend) | `HMS` | System |
| Test Runner scratch script, not in the repo (A1, §3.4) | `HMT` | Trusted input |
| Existing unit files (extend) | continue `US`, `SH`, `UT`, `UH`, `UD`, `FG`, `UC`, `UN`, `UK` | Unit |

Register both new unit files and `integration/menu.test.js` in `js/tests/setup.html`.

### 1.2 Shared unit fixtures

- **`makeMenuRig({ puzzle, theme = 'minimalist', left = false, narrow = false })`** in
  `ui-menu.test.js`: builds `.menu-wrap#menu-root` with `#menu-button` (static markup of
  aspec §3.2, including `aria-*`) and `#app-menu[role=menu][hidden]`, plus an outside
  `<select id="t-next">`, an outside `<button id="t-outside">` and an outside non-focusable
  `<div id="t-area">`. Stubs: `makeFakeGameState({ puzzle })`; `themes` with
  `options = THEME_OPTIONS`, a mutable `current()` and an `apply` spy that updates it;
  `hand` with a mutable `isLeft()` and a `toggle` spy that flips it; `onStatistics`,
  `onShare`, `onReset` spies that record `document.activeElement` and `isOpen()` at call
  time; `nextFocus` returning `#t-next`; **fake media** `{ matches: narrow,
  addEventListener(type, fn) { this._fn = fn } }` with a `flip(matches)` helper that sets
  `matches` and calls `_fn({ matches })`. Removes everything in `afterEach`.
- **`docKeySpy()`**: adds bubble-phase `keydown` listeners on `document` and `window`,
  returns call counts and a `remove()`.
- **`key(el, key, mods)`**: dispatches a bubbling, cancelable `keydown` on `el`, returns the
  event (for `defaultPrevented`).
- **Stubbing `document.activeElement`**: `Object.defineProperty(document, 'activeElement',
  { configurable: true, get: () => x })`, deleted in `afterEach`. Used only where a branch
  is otherwise unreachable (MN105, MN106).
- **(A1) `makeMenuRig`** also provides `modal = { open: false }`, read by
  `hooks.modalOpen` (added by the Implementor). A1 also put `aria-keyshortcuts="M"` on the
  button markup; A2 removed it, as in `index.html`. Tests that need an `<input>` or `<textarea>` append their own and remove
  it through `cleanups`.
- **(A2) `makeMenuRig`** also provides `letters` (`hooks.letterShortcuts`): settable, default on,
  with a `toggle` call count.
- **(A1) Dispatch target.** M events go to the focused element, or `document.body` when
  nothing is focused: `key(document.activeElement, 'm')`. Never dispatch on `document`
  (the form guard reads `e.target`).
- **(A1) `expectIgnored(el, k, mods)`**: records the focused element, dispatches, then
  asserts menu closed, `aria-expanded="false"`, focus unchanged, `defaultPrevented` false.
- **(A1) Positive control.** Every test that asserts M is ignored ends by removing the
  blocking condition in the same rig or frame and asserting that a plain `m` opens the menu.
  Otherwise a missing listener would satisfy it.
- **(A1) No call counts** of `themes.current`, `hand.isLeft`, `modalOpen` or `focus` for an
  M opening (aspec §14; §5 item 10).

---

## 2. Test Inventory — Unit

### 2.1 `unit/ui-menu.test.js` (new)

#### A. Mount and markup (fspec §4.5, §5.1; aspec §4.2)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN1 | (A2) renders the ten items in order with ids and roles | mount | `#app-menu .mi` = `mi-stats`, `mi-share`, `mi-reset`, `mi-theme-minimalist`, `-coffee`, `-school`, `-terminal`, `-mountain`, `mi-hand`, `mi-letters`; roles `menuitem`×3, `menuitemradio`×5, `menuitemcheckbox`×2; every item `class="mi"`, `tabindex="-1"` |
| MN2 | Game items carry the specified names and popups | mount | `#mi-stats`: `aria-label="Statistics"`, `aria-haspopup="dialog"`, `.mi-label` "Statistics…". `#mi-share`: `aria-label="Share puzzle link"`, no `aria-haspopup`, label "Share puzzle", `.mi-hint` "Copy link" with `aria-hidden="true"`. `#mi-reset`: `aria-label="Reset puzzle"`, `aria-haspopup="dialog"`, label "Reset puzzle…" |
| MN3 | (A2) theme items are named by their label text | mount | each theme item: no `aria-label`; `.mi-label` text = `THEME_OPTIONS[i].label`; `data-theme` = value; `.mi-radio` and `.mi-swatch` `aria-hidden="true"`. `#mi-hand` and `#mi-letters`: labels "Left-handed" and "Quick keys", `.mi-switch-track` `aria-hidden="true"` |
| MN4 | (A2) sections are groups labelled by their headings, headings hidden | mount | Game group `role=group`, `aria-labelledby="mh-game"`; theme group `aria-labelledby="mh-settings mh-theme"`; `.mi-switches` (holding `#mi-hand` and `#mi-letters`) `role=group`, `aria-labelledby="mh-settings"`; `#mh-game`/`#mh-settings`/`#mh-theme` text "Game"/"Settings"/"Theme", each `aria-hidden="true"`; section wrappers `role="none"`; resolved names "Game", "Settings Theme", "Settings" |
| MN5 | labels are inserted as text, never HTML | `themes.options = [{ value: 'x', label: '<b>X</b>' }]` | `#mi-theme-x .mi-label` has no element children; `textContent === '<b>X</b>'` |
| MN6 | mounts closed | mount | `#app-menu` `hidden`; button `aria-expanded="false"`, `aria-haspopup="menu"`, `aria-controls="app-menu"`; `isOpen() === false` |
| MN7 | NARROW_QUERY is the CSS breakpoint | — | `NARROW_QUERY === '(max-width: 780px)'` |
| MN8 | without an injected media query, mount uses matchMedia(NARROW_QUERY) | stub `window.matchMedia` to record its argument and return a fake media; omit `hooks.media`; restore after | called once with `NARROW_QUERY`; (A2) ArrowUp-open then `ArrowUp` lands on the item the fake's `matches` implies (Mountain) |
| MN9 | isOpen tracks the open state | open, close | `false → true → false` |

#### B. Menu button (fspec §4.1–4.3; aspec §4.6)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN10 | clicking the closed button opens on the first item | click `#menu-button` | `hidden` false; `aria-expanded="true"`; focus `#mi-stats`; it alone has `tabindex="0"` |
| MN11 | Enter on the closed button opens on the first item and prevents the default | `key(button,'Enter')` | open; focus `#mi-stats`; `defaultPrevented` (the mechanism that keeps keyboard-open from synthesizing a deselecting click) |
| MN12 | Space on the closed button opens on the first item | `' '` | as MN11 |
| MN13 | ArrowDown on the closed button opens on the first item | `ArrowDown` | open; `#mi-stats`; prevented |
| MN14 | (A2) ArrowUp on the closed button opens on the last item (wide) | `narrow:false`; `ArrowUp` | focus `#mi-letters`; prevented |
| MN15 | (A2) ArrowUp on the closed button opens on Quick keys (narrow) | `narrow:true`; `ArrowUp` | focus `#mi-letters` |
| MN16 | other keys on the closed button bubble untouched | for `'5'`, `'p'`, `'c'`, `Escape`, `Backspace` | not prevented; menu closed; `docKeySpy` document count +1 each |
| MN17 | clicking the button while open closes with focus on the button | open; click button | closed; `aria-expanded="false"`; focus button |
| MN18 | Enter and Space on the button while open close it | open; focus button; `Enter` (then reopen, `' '`) | closed; focus button; prevented |
| MN19 | ArrowDown and ArrowUp on the button while open do nothing but prevent | open; focus button; `ArrowDown`, `ArrowUp` | still open; focus button; prevented |

#### C. State synchronized on open (fspec §5.3–5.6; aspec §4.10)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN20 | the current theme is the one checked item | `theme:'school'`; open | `#mi-theme-school` `aria-checked="true"`; the other four `"false"` |
| MN21 | Left-handed reflects the preference | `left:true` → open → `"true"`; separate rig `left:false` → `"false"` | as stated |
| MN22 | Share and Reset are aria-disabled with no puzzle | `puzzle:null`; open | both `aria-disabled="true"`; still `tabindex` -1 (focusable by roving) |
| MN23 | Share and Reset carry no aria-disabled with a puzzle | puzzle set; open | `hasAttribute('aria-disabled') === false` on both; Statistics never has it |
| MN24 | opening resyncs state changed while closed | `theme:'school'`; open/close; set `current()` → `'coffee'`, `isLeft()` → true without activation; reopen | Coffee checked; `#mi-hand` `"true"` |

#### D. Roving focus and navigation (fspec §4.4; aspec §4.5, §4.7)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN30 | (A2) ArrowDown walks every item with exactly one tab stop | open; `ArrowDown` ×9 | focus visits items 2–10 in order; after each step exactly one item has `tabindex="0"` and it is `document.activeElement`; prevented |
| MN31 | (A2) ArrowDown wraps from the last item to the first | focus `#mi-letters`; `ArrowDown` | `#mi-stats` |
| MN32 | (A2) ArrowUp moves back and wraps from the first item to the last | focus `#mi-reset`; `ArrowUp` → `#mi-share`; from `#mi-stats` `ArrowUp` | `#mi-share`; then `#mi-letters` |
| MN33 | (A2) Home and End go to the first and last visible items (wide) | focus a theme item; `End`, then `Home` | `#mi-letters`; `#mi-stats`; both prevented |
| MN34 | (A2) narrow: Left-handed is skipped by every navigation key | `narrow:true`; `End` → Quick keys; `ArrowDown` from Quick keys → Statistics; `ArrowUp` from Statistics → Quick keys; `ArrowUp` → Mountain; `ArrowDown` → Quick keys | as stated; `#mi-hand` never focused |
| MN35 | disabled items are not skipped | `puzzle:null`; open; `ArrowDown` ×2 | `#mi-share`, then `#mi-reset` |
| MN36 | ArrowLeft and ArrowRight do nothing but prevent | focus `#mi-share`; each | focus unchanged; open; prevented |
| MN37 | (A2) focus moved programmatically before the first move still roves correctly | open; `_current` is Statistics; `ArrowUp` | `#mi-letters`; Statistics back to `-1` (covers `_focusItem` with a previous `_current`) |

#### E. Type-ahead (fspec §4.4, §9.1; aspec §4.7)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN40 | a letter moves to the next item whose label starts with it, wrapping | focus Statistics; `'s'` ×3 | Share puzzle → School → Statistics; each prevented |
| MN41 | C moves to Coffee Shop | focus Statistics; `'c'` | `#mi-theme-coffee` |
| MN42 | matching is case-insensitive and starts after the focused item | focus Statistics; `'M'`, `'m'`, `'m'` | Minimalist → Mountain → Minimalist |
| MN43 | the only match wraps back to itself | focus Coffee; `'c'` | focus stays Coffee; prevented |
| MN44 | wide: L reaches Left-handed | `'l'` from Statistics | `#mi-hand` |
| MN45 | narrow: L finds no visible match | `narrow:true`; focus Statistics; `'l'` | focus unchanged; prevented |
| MN46 | digits and unmatched letters do nothing but are consumed | `'5'`, `'1'`, `'x'` | focus unchanged; prevented; menu open |
| MN47 | a modified letter is not type-ahead and keeps its default | `{key:'m', ctrlKey}`, `{key:'m', metaKey}`, `{key:'m', altKey}` (three cases, one per operand) | focus unchanged; **not** prevented |
| MN48 | named non-printable keys do nothing and keep their default | `Backspace`, `Delete`, `F5`, `Shift`, `{key:'z', ctrlKey}` | focus unchanged; not prevented; menu open |

#### F. Closing from the keyboard (fspec §4.3; aspec §4.4, §4.7)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN50 | Escape closes and returns focus to the button | focus a theme item; `Escape` | closed; `aria-expanded="false"`; focus button; every item `tabindex="-1"`; prevented |
| MN51 | Tab closes and moves to the next tab stop | `Tab` | closed; focus `#t-next`; prevented |
| MN52 | Tab with no next target closes without throwing | `nextFocus: () => null`; `Tab` | closed; no exception |
| MN53 | Shift+Tab closes and returns focus to the button | `{key:'Tab', shiftKey}` | closed; focus button; prevented |
| MN54 | close() on a closed menu never moves focus | focus `#t-outside`; `close({ focusButton: true })` | focus `#t-outside`; `aria-expanded` unchanged |
| MN55 | close() without focusButton leaves focus alone | open (focus on an item); call `close()` | closed; button `focus` not called |

#### G. Game shortcut suppression (fspec §9.1; aspec §4.7, §10, §14)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN60 | no key pressed on a focused item reaches a document or window listener | for each of `'1'`, `'9'`, `'c'`, `'C'`, `'p'`, `'P'`, `Backspace`, `Delete`, `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Home`, `End`, `{z,ctrl}`, `{z,meta}`, `{m,alt}`, `F5`, **(A1)** plain `m` and `M`: reopen if needed, focus a theme item, `key(item, …)` | `docKeySpy` document and window counts stay 0 |
| MN61 | keys that act on the menu are also isolated | `Enter` on a theme item, `' '` on `#mi-hand`, `Escape`, `Tab`, `Shift+Tab` | document/window counts 0 |
| MN62 | browser shortcuts keep their default inside the menu | `{key:'z', ctrlKey}` on an item | not prevented; document count 0 |
| MN63 | after closing, the same key from the button reaches the game | `Escape` to close; `key(button,'5')` | document count 1 |

#### H. Pointer inside the menu (fspec §4.4; aspec §4.8)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN70 | mouse hover focuses the item | open; `PointerEvent('pointermove', { pointerType:'mouse', bubbles:true })` on `#mi-theme-school` | focus School; it alone `tabindex="0"` |
| MN71 | hovering the focused item does not refocus it | count `focus` events on Statistics; pointermove on Statistics | count 0; roving unchanged |
| MN72 | touch and pen moves do not move focus | pointermove with `pointerType` `'touch'`, then `'pen'`, on School | focus stays Statistics |
| MN73 | a move over a heading or section gap does nothing | pointermove on `#mh-settings` | focus unchanged |
| MN74 | clicking an item activates it | click `#mi-stats` | `onStatistics` called once; closed |
| MN75 | clicking a non-item inside the menu does nothing | click `#mh-game` | open; no hook called |

#### I. Activation (fspec §5.2–5.6, §8.1; aspec §4.9)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN80 | Statistics closes with focus on the button before the dialog opens | `Enter` on Statistics | `onStatistics` saw `activeElement === button`, `isOpen() === false`; called once |
| MN81 | Statistics is available with no puzzle | `puzzle:null`; activate | `onStatistics` called |
| MN82 | enabled Share closes to the button, then shares | puzzle set; activate Share | `onShare` saw button focus and closed menu; called once; `onReset` not called |
| MN83 | disabled Share does nothing and keeps the menu | `puzzle:null`; `Enter` on Share | `onShare` not called; open; focus Share |
| MN84 | enabled Reset closes to the button, then opens its confirmation | activate Reset | `onReset` saw button focus, closed; called once; `onShare` not called |
| MN85 | disabled Reset does nothing and keeps the menu | `puzzle:null`; `' '` on Reset; also click | `onReset` not called (both paths); open; focus Reset |
| MN86 | a theme other than the current one is applied and checked; menu stays | current `minimalist`; `Enter` on Coffee | `apply('coffee')` once; Coffee `aria-checked="true"`, Minimalist `"false"`; open; focus Coffee |
| MN87 | the current theme re-chosen does nothing | `Enter` on Minimalist | `apply` not called; open; checked unchanged |
| MN88 | Left-handed toggles and reflects; menu stays | `left:false`; `Enter` on `#mi-hand` ×2 | `toggle` called twice; `aria-checked` `"true"` then `"false"`; open; focus `#mi-hand` |

#### J. Live updates (fspec §5.3, §5.4, §11; aspec §4.10)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN90 | a puzzle landing while open enables Share and Reset | `puzzle:null`; open; set `state.puzzle`; `_emit('changed', { changed: new Set(['puzzle']), action:{type:'NEW_PUZZLE'} })` | `aria-disabled` removed from both; menu open; focus unchanged |
| MN91 | losing the puzzle while open disables them | puzzle set; open; `state.puzzle = null`; emit `puzzle` | both `aria-disabled="true"` |
| MN92 | unrelated changes do not resync | puzzle set; open; `state.puzzle = null`; emit `changed: {'selected'}` | attribute still absent |
| MN93 | the win state closes the menu without moving focus to the button | open, focus a theme item; `state.won = true`; emit `{'won'}` | closed; `activeElement !== button` |
| MN94 | a won flag turning false keeps the menu open | open; `state.won = false`; emit `{'won'}` | open |
| MN95 | the win state with the menu closed is a no-op | closed; `state.won = true`; emit `{'won'}` | no throw; `aria-expanded="false"`; focus unchanged |

#### K. Closing from outside (fspec §4.3, §8.2; aspec §4.11)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN100 | focus moving outside closes the menu and stays where it went | open; `#t-outside.focus()` | closed; focus `#t-outside` |
| MN101 | focus moving between items keeps the menu open | open; `ArrowDown` | open |
| MN102 | outside focus while closed is ignored | closed; focus `#t-outside` | no change; no throw |
| MN103 | an outside click with focus on body closes and focuses the button | open; `item.blur()` (focus → body); click `#t-area` | closed; focus button |
| MN104 | an outside click on a non-focusable target while an item has focus focuses the button | open (focus on item); click `#t-area` | closed; focus button (the item is inside `#app-menu`) |
| MN105 | an outside click with no active element focuses the button | open; stub `activeElement` → `null`; click `#t-area` | closed; button `focus` called |
| MN106 | an outside click with focus already elsewhere leaves it there | open; stub `activeElement` → `#t-outside` (no `focusin`); click `#t-area` | closed; button `focus` not called |
| MN107 | a click while closed does nothing | closed; click `#t-area` | button `focus` not called |
| MN108 | the outside click still reaches its target | spy `click` on `#t-outside`; open; click it | spy called; event not prevented; menu closed |

#### L. Breakpoint crossing (fspec §11; aspec §4.5)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN110 | (A2) narrowing while Left-handed has focus moves focus to Quick keys | `narrow:false`; open; `End`, `ArrowUp`; `media.flip(true)` | focus Quick keys, `tabindex="0"`; `#mi-hand` `-1`; open; `#sr-live` (if mounted) unchanged |
| MN111 | narrowing with focus on another item leaves it | focus School; `flip(true)` | focus School |
| MN112 | narrowing while closed does nothing | closed; `flip(true)` | focus unchanged; closed |
| MN113 | (A2) a widening change does not move focus | `narrow:false`; open; `End`, `ArrowUp`; `flip(false)` | focus `#mi-hand` |
| MN114 | (A2) after widening, Left-handed is reachable again | `narrow:true`; open; `flip(false)`; `End`, `ArrowUp` | `#mi-hand` |
| MN115 | native focus on an item (touch/pen tap) syncs roving state (review v1 B1) | open; `#mi-theme-school.focus()` directly (no `_focusItem`); `ArrowDown` | focus is the item after School; exactly one item has `tabindex="0"` and it is the focused item |
| MN116 | `mousedown` on a non-item part of the menu (heading, padding) keeps focus on the current item (review v1 obs. 1) | open; dispatch `mousedown` on a section heading | event `defaultPrevented`; `mousedown` on an item is not prevented |

#### M. Global shortcut (A1; fspec §9.2, §4.4, §11; aspec §4.7, §4.12)

"Opens" = `#app-menu` shown, `aria-expanded="true"`, focus `#mi-stats`, which alone has
`tabindex="0"`, event prevented. "Ignored" = `expectIgnored`.

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN120 | m with nothing focused opens the menu on the first item | blur everything; `m` on `body` | opens; `gs.dispatch.calls` empty |
| MN121 | matching ignores case, Shift and Caps Lock | three cases from `body`: `{M}` (Caps Lock), `{M, shiftKey}`, `{m, shiftKey}` (Caps Lock + Shift); Escape between | each opens |
| MN122 | m from an element elsewhere on the page opens the menu | focus `#t-outside`; `m` | opens; no `click` on `#t-outside` (spy) |
| MN123 | m on the closed menu button opens the menu | focus button, `click` spy on it; `m` | opens; click spy 0 |
| MN124 | Escape after opening with m returns to the menu button | focus `#t-outside`; `m`; `Escape` | closed; focus `#menu-button`, not `#t-outside` |
| MN125 | a modified m is ignored | separate cases from `body`: `ctrlKey`; `metaKey`; `altKey`; plus `ctrlKey`+`altKey` (AltGr). Control: plain `m` | ignored ×4; control opens |
| MN126 | an auto-repeated m does not open the menu | `{m, repeat}` on `body`; on the closed menu button (as after Escape with M held); on `#t-outside`. Control: `m` without repeat | ignored ×3; control opens |
| MN127 | a form control keeps m | separate cases, each focused: `<input type="text">`; `<input readonly>`; `<select>` (`#t-next`); `<textarea>`. Control: from `body` | ignored ×4; control opens |
| MN128 | m is ignored while a dialog is open | `rig.modal.open = true`; `m` from `body`, then from `#t-outside`. Control: set `false` with no remount (evaluated at press time) | ignored ×2; control opens |
| MN129 | other keys and keyless keydowns do not open the menu | `n`, `N`, `µ`, `Enter`, `Escape`, `Alt`, `p`, `c`; and `new Event('keydown', { bubbles, cancelable })` (no `key`), with a `window` `error` spy. Control: `m` | ignored each; no error; control opens (`defaultPrevented` is not asserted for `p`/`c`: other files’ listeners on the shared page can set it) |
| MN130 | m opens in every game state and changes none | three rigs: `puzzle: null`; puzzle with `generating: true`; `won: true`; `m` on `body` | opens; Share and Reset `aria-disabled` only with `puzzle: null`; state fields unchanged; `gs.dispatch.calls` empty |
| MN131 | holding m opens the menu and stays on Statistics | `m` on `body`, then `{m, repeat}` ×5 on the focused element | open; focus `#mi-stats` |
| MN132 | m on a focused item is type-ahead only | open; `docKeySpy`; `m`, then `M` | Minimalist, then Mountain (not back to Statistics); open; spy document/window 0; both prevented |
| MN133 | an auto-repeated letter in the menu is consumed but does not move focus | open; `{m, repeat}`, `{s, repeat}`, `{x, repeat}` on Statistics. Control: `m` | focus unchanged and prevented ×3, open; control moves to Minimalist |
| MN134 | (A2) arrows and End still repeat | open; `{ArrowDown, repeat}` ×2, `{End, repeat}` | Share → Reset; then `#mi-letters` |
| MN135 | m with the menu open and focus on body goes to the first item | open; focus School; `item.blur()`; `m` on `body` | open throughout; focus `#mi-stats`; it alone `tabindex="0"` (School back to -1); prevented |
| MN136 | m with the menu open and focus on the menu button goes to the first item | open; focus button (inside root, so the menu stays open); `m` | as MN135; not a toggle |
| MN137 | an auto-repeated Enter or Space does not activate an item | open; Enter, Space with `repeat`; then Enter | consumed, menu open, focus unmoved; then activates |

#### N. Quick keys (A2; fspec §5.7, §9.2; aspec §4.13)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| MN138 | Quick keys reflects the setting, resynced on open | off at mount; set on while closed; reopen | `"false"`, then `"true"` |
| MN139 | Quick keys toggles at once; menu stays | on; Enter, Space, then a click on `#mi-letters` | `toggle` ×3; `aria-checked` and the button's `aria-keyshortcuts` change together each time; open; focus `#mi-letters`; theme and hand untouched |
| MN140 | aria-keyshortcuts at mount follows the setting | rig markup without the attribute; mount off, menu never opened; separate rig on | absent; `"M"` |
| MN141 | m is ignored while quick keys are off | off; `m`, `M` from `body`, `#t-outside`, the menu button. Control: on, no remount | ignored; control opens |
| MN142 | type-ahead is unaffected while off | off; open by click; `m`, `c`, `p` (no match) | Minimalist, Coffee Shop, unchanged; all prevented |
| MN143 | Q reaches Quick keys (two cases: wide, narrow) | wide: `q`, `l`, `l`; narrow: `q` ×2 | wide: `#mi-letters`, `#mi-hand`, `#mi-hand`; narrow: `#mi-letters` both times; all prevented |
| MN144 | m is ignored while off with the menu open and focus on body | off; open; blur; `m` | open; focus `body`; not prevented |
| MN145 | narrowing with focus on Quick keys leaves it | open; `End`; `flip(true)` | focus `#mi-letters` |

### 2.2 `unit/ui-requestFocus.test.js` (new) — aspec §6

Arrange: real elements in the test document (`#t-new` button, `#t-diff` select, `#t-grid`
div `tabindex=0`, `button.busy-cancel`, `#t-other` button), `focus` spies on the targets,
and `createRequestFocus({ newPuzzle, difficulty, grid, doc })`. *Nowhere (body)* = blur
everything; *nowhere (null)* = fake `doc = { activeElement: null, body: document.body }`.

| ID | Origin / status | Focus before | Expected focus call |
|---|---|---|---|
| RQF1 | new-puzzle / loaded | New Puzzle | grid |
| RQF2 | new-puzzle / loaded | busy Cancel | grid |
| RQF3 | new-puzzle / loaded | body | grid |
| RQF4 | new-puzzle / loaded | null (fake doc) | grid |
| RQF5 | new-puzzle / loaded | other element | none (unchanged) |
| RQF6 | new-puzzle / cancelled | other element | New Puzzle (unconditional) |
| RQF7 | new-puzzle / cancelled | busy Cancel | New Puzzle |
| RQF8 | new-puzzle / fallback-declined | New Puzzle | New Puzzle |
| RQF9 | new-puzzle / fallback-declined | body | New Puzzle |
| RQF10 | new-puzzle / fallback-declined | busy Cancel | none (O2: not in the guard) |
| RQF11 | new-puzzle / fallback-declined | other (e.g. menu button) | none (O2 menu case) |
| RQF12 | new-puzzle / failed | busy Cancel | New Puzzle |
| RQF13 | new-puzzle / failed | body | New Puzzle |
| RQF14 | new-puzzle / failed | null (fake doc) | New Puzzle |
| RQF15 | new-puzzle / failed | other | none |
| RQF16 | difficulty / loaded | other | selector (unconditional, N1/D10) |
| RQF17 | difficulty / loaded | grid | selector |
| RQF18–20 | difficulty / cancelled, fallback-declined, failed | busy Cancel | selector |
| RQF21–23 | difficulty / cancelled, fallback-declined, failed | body | selector |
| RQF24–26 | difficulty / cancelled, fallback-declined, failed | other | none |
| RQF27 | difficulty / failed | null (fake doc) | selector |
| RQF28 | either origin / replaced, needs-accept-fallback (4 cases) | body | none |
| RQF29 | either origin / an unknown status | body | none (default arm) |
| RQF30 | `doc` omitted defaults to `document` | real body focus; new-puzzle / failed | New Puzzle |
| RQF31 | a target getter returning null does not throw | `grid: () => null`; new-puzzle / loaded from body | no exception (only if the implementation uses `?.`; otherwise drop and note) |
| RQF32 | "on Cancel" is judged by class, not identity | a second element with class `busy-cancel` focused; new-puzzle / failed | New Puzzle |
| RQF33 | new-puzzle / loaded, `byKeyboard` | New Puzzle | New Puzzle |
| RQF34 | new-puzzle / loaded, `byKeyboard` | busy Cancel | New Puzzle |
| RQF35 | new-puzzle / loaded, `byKeyboard` | body | New Puzzle |
| RQF36 | new-puzzle / loaded, `byKeyboard` | other element | none (unchanged) |
| RQF37 | new-puzzle / loaded, `byKeyboard: false` | New Puzzle | grid |

"Expected" also asserts no other target's `focus` spy fired.

### 2.3 `unit/ui-stats.test.js` (extended; US1–US5 repaired by the Implementor)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| US6 | builds a closed, labelled modal dialog | mount into a test root | `#stats-backdrop.modal-backdrop` `role=dialog`, `aria-modal="true"`, `aria-labelledby="stats-dialog-title"`; title text "Statistics"; no `.open`; `.modal.modal-stats`; table `aria-label="Game statistics by difficulty"`; three `th[scope=col]` Level/Tried/Won; `#stats-close` `type=button` text "Close"; no `.stats-heading`; `isOpen() === false` |
| US7 | the current row's name says it is the current level | puzzle `medium`; stats medium 4/2 | medium row `aria-label="Medium, current level: 4 attempted, 2 won"`, `.active-diff`; every other row `"<Label>: N attempted, M won"` |
| US8 | no row is current before a puzzle | `puzzle:null` | no `.active-diff`; no label contains "current level" |
| US9 | no row is current for an Unrated puzzle | puzzle `unrated` | as US8 |
| US10 | the table stays current while open | open; fire `stats-changed` with new counts; then change puzzle tier and emit `{'puzzle'}` | counts updated; current row and its label move to the new tier; still open |
| US11 | open moves focus to Close | `open(trigger)` | `.open` present; focus `#stats-close`; `isOpen() === true` |
| US12 | Close returns focus to the trigger | open; click Close | `.open` absent; focus trigger; `isOpen() === false` |
| US13 | Escape closes and returns focus | open; Escape on Close | closed; focus trigger; prevented |
| US14 | Tab and Shift+Tab are trapped on Close | open; `Tab`, `Shift+Tab` | focus Close; open; both prevented |
| US15 | no key inside the dialog reaches the game | open; `docKeySpy`; `'5'`, `'p'`, `'c'`, `Backspace`, `ArrowDown`, `Home`, `{z,ctrl}`, `Escape`, `Tab` | document/window counts 0 |
| US16 | other keys keep their default | open; `'5'`, `{z,ctrl}` | not prevented; open |
| US17 | close() when not open does nothing | focus `#t-other`; `close()` | focus unchanged |
| US18 | the trigger is forgotten after closing | open; close; focus `#t-other`; `close()` | focus unchanged |
| US19 | a backdrop click does not close | open; click `#stats-backdrop` | open |
| US20 | opening and closing change no game or statistics state | open; close | `dispatch.calls` empty; fake statistics has no write method called |
| US21 | a stats map of null renders zeros | `statistics.get = () => null` | every row 0/0 (pre-existing arm in the reworked module) |
| US22 | a missing tbody is tolerated | remove `#stats-tbody`; fire `stats-changed` | no throw. *Only if the `if (!tbody)` guard survives the rework; if the Implementor removes it, drop this test.* |
| US23 | focus on the dialog itself | focus the backdrop; Tab, Shift+Tab, Escape | focus Close; focus Close; closed with focus on the trigger |
| US24 | an auto-repeated Enter does not press Close | Enter with `repeat`, then without | prevented, dialog open; then default kept |

### 2.4 `unit/ui-share.test.js` (extended; SH1–SH16 repaired by the Implementor)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| SH17 | share() with no puzzle does nothing | `puzzle:null`; `await share()` | `copy` not called; no notice; live region empty |
| SH18 | a successful copy shows and announces the copied notice | copy → true | notice "Link copied to clipboard."; announced; `copy` called with `buildShareUrl(givens, getHref())` |
| SH19 | a failed copy shows the link; Dismiss focuses `returnFocus()` | copy → false; `returnFocus` returns `#a`, then switch it to `#b` before Dismiss | link notice shown; announcement text unchanged; after Dismiss focus is `#b` (resolved at dismiss time) |
| SH20 | mount takes no button and owns no disabled state | mount; emit `{'puzzle'}` with puzzle null | no element in the document gains `disabled`; `mount` returns `{ share }` |
| SH21 | only NEW_PUZZLE hides the notice | show a notice; emit `changed` action `RESET_PUZZLE`; then `NEW_PUZZLE` | notice kept, then hidden |

### 2.5 `unit/ui-themes.test.js` (extended)

| ID | Name | Expected |
|---|---|---|
| UT8 | THEME_OPTIONS lists every theme in THEME_CLASSES order | 5 entries; `value` = class minus `theme-`; `label` = display name ("Coffee Shop", "Digital Terminal", …) |
| UT9 | currentTheme returns the applied theme | body `theme-coffee` → `'coffee'` |
| UT10 | currentTheme falls back to the default with no theme class | `body.className = ''` → default's value (`'minimalist'`) |
| UT11 | the menu's apply path announces the display name | `applyTheme('theme-' + 'terminal')` → live region "Theme changed to Digital Terminal." |
| UT12 | bindThemeSelect is gone | `'bindThemeSelect' in themesModule === false` |

### 2.6 `unit/ui-handedness.test.js` (extended; UH15–UH19 replaced)

| ID | Name | Expected |
|---|---|---|
| UH20 | toggleHandedness from right turns left-hand mode on | `data-hand="left"`; cookie `left`; on announcement |
| UH21 | toggleHandedness from left turns it off | attribute absent; cookie `right`; off announcement |
| UH22 | two toggles restore the original state | attribute absent |
| UH23 | bindHandToggle is gone | not exported |

### 2.7 `unit/ui-dialog.test.js` (extended)

| ID | Name | Expected |
|---|---|---|
| UD14 | beforeOpen runs before the trigger is captured | focus `#a`; `beforeOpen` focuses `#b`; open; Cancel | focus returns to `#b` |
| UD15 | beforeOpen runs once per open, before the dialog shows | hook records whether `#modal-backdrop` is open at call time | called once; dialog not yet open at call time |
| UD16 | mount(root) with no options still opens | default-object arm | dialog opens; no throw |
| UD17 | mount(root, {}) with no beforeOpen still opens | default-property arm | as UD16 |
| UD18 | (A1) isOpen follows open, Cancel and Escape | read before `open`; after `open`; after Cancel; `open` again, after Escape | `false`, `true`, `false`, `false` |
| UD19 | (A1) isOpen is false once confirmed | `onConfirm` records `isOpen()`; confirm | `false` inside `onConfirm` and after |
| UD20 | (A1) isOpen is false when onCancel runs | `onCancel` records `isOpen()`; Cancel | `false` |
| UD21 | (A1) isOpen stays true when a second open replaces the first | `open` ×2; then Cancel | `true` after each `open`; `false` after Cancel |
| UD22–UD25 | confirmation key and focus isolation (bug fix 2026-11-29) | keys inside the dialog; Tab, Shift+Tab, Escape from the backdrop | no keydown reaches `document`; backdrop focusable, not a Tab stop; focus stays inside; Escape closes |

### 2.8 `unit/foreground.test.js` (extended)

Use the existing fake provider/dialog fixtures of FG1–FG41.

| ID | Name | Expected |
|---|---|---|
| FG42 | startNew reports `loaded` to onOutcome after afterLoad | order: `NEW_PUZZLE` dispatched, `afterLoad`, then `onOutcome({status:'loaded'})` |
| FG43 | startNew reports `cancelled` on cancel() | `{status:'cancelled'}` |
| FG44 | startNew reports `replaced` when superseded | first request's onOutcome `{status:'replaced'}` |
| FG45 | startNew reports `fallback-declined` from the fallback dialog's Cancel | `{status:'fallback-declined'}` |
| FG46 | startNew reports `failed` on a provider error | `{status:'failed'}` |
| FG47 | startNew with no onOutcome still loads | default arm (FG23/24/34 already pass this; assert explicitly) |

### 2.9 `unit/ui-controls.test.js` (extended)

| ID | Name | Expected |
|---|---|---|
| UC20 | renders the next-game cluster | `.difficulty-row` › `label[for=difficulty-select]` "Difficulty" + `.next-game[role=group][aria-label="Next game"]` containing `#difficulty-select` then `#btn-new` |
| UC21 | New Puzzle keeps its id, name and type | `#btn-new` `type=button`, classes `btn btn-new`, `aria-label="Start new puzzle"`, text "New Puzzle"; selector `aria-label="Select difficulty level"` |
| UC22 | controls.js wires no New Puzzle action | click `#btn-new` → `dispatch.calls` empty |

### 2.10 `unit/ui-numpad.test.js` (extended)

| ID | Name | Expected |
|---|---|---|
| UN16 | the pad is a group named Number pad, not a toolbar | `.numpad[role=group][aria-label="Number pad"]`; no `[role=toolbar]` in the root |
| UN17 | two labelled tool groups in the specified order | "Input and help" = `#btn-mode`, `#btn-coach`, `#btn-hint`; "Corrections" = `#btn-undo`, `#btn-clear`, `#btn-erase-all` |
| UN18 | DOM order is the Tab order of fspec §7.2 | all buttons: digits 1–9, mode, coach, hint, undo, clear, erase-all, check |
| UN19 | Check, the completion message and the digits are outside both tool groups | `#btn-check`, `#completion-msg` not inside `.tool-group`; `#numpad-digits` has no role |
| UN20 | buttons keep their names and default state | each tool button's `aria-label`/`aria-pressed`/`disabled` default equals the pre-feature values (table in the test) |

### 2.11 `unit/ui-keyboard.test.js` (extended; aspec §7.7, O4)

| ID | Name | Arrange | Expected |
|---|---|---|---|
| UK17 | an arrow key on the focused grid container moves DOM focus to the selected cell | grid in `#grid-root`; container focused; fake state `selected` set to 0 by the dispatch stub; `ArrowRight` | `ARROW_NAV` dispatched; after one `requestAnimationFrame`, focus on `.cell[data-index="0"]` |
| UK18 | an arrow key with focus on a cell does not refocus from keyboard.js | cell 4 focused, `selected` 4; `ArrowDown`; spy `focus` on every cell | `ARROW_NAV` dispatched; no cell `focus` call from keyboard.js after a frame |
| UK19 | container focused but no selection after dispatch | stub leaves `selected` null | no focus call; no throw (null guard arm, if present) |
| UK20 | an arrow with a selection and focus outside the grid dispatches without moving focus | `selected` 3; focus a pad button | `ARROW_NAV`; focus stays on the button |

(A2) Quick keys off (`applyLetterShortcuts(false, false)`, restored in `afterEach`):

| ID | Name | Expected |
|---|---|---|
| UK25 | P is left to the browser while off | `p`, `P`, Shift+`P`: no dispatch, not prevented. Control: on → `TOGGLE_MODE` |
| UK26 | every other key still acts while off | digit, Backspace, Delete, arrow, Home, Ctrl+Z dispatch; Escape closes an open dialog |

### 2.12 Architecture

`arch.test.js`: `/js/ui/menu.js` and `/js/ui/requestFocus.js` join `UI_MODULES` and
`ALWAYS_LOADED` (aspec §13.1 — Implementor). The QE Test Writer verifies both entries exist.
**(A2)** `/js/ui/letterShortcuts.js` joins `UI_MODULES`.

### 2.13 `unit/ui-letterShortcuts.test.js` (new, A2)

| ID | Name | Expected |
|---|---|---|
| ULS1 | init with no cookie means on | on; cookie `on`; silent |
| ULS2 | init applies a saved off | off; cookie `off`; silent |
| ULS3 | init treats an unrecognized value as on | on; cookie `on` |
| ULS4 | init applies a saved on | on |
| ULS5 | apply sets, saves and announces, both ways | state, cookie, fspec §10 strings |
| ULS6 | apply with `shouldAnnounce` false is silent | live region empty |
| ULS7 | toggle flips, saves and announces each time | off then on |

---

## 3. Test Inventory — Integration and System

### 3.1 `integration/menu.test.js` (new)

Every test: `createApp('/index.html', { width, height })`, `await waitForPuzzle(frame)`
before acting (except HMI12, which acts before the first puzzle on purpose), keys
dispatched on the frame's active element.

| ID | Name | Size | Arrange / Act | Expected |
|---|---|---|---|---|
| HMI1 | the menu button is the first tab stop and the menu overlays the board | 1100×900, 400×800 | collect displayed focusables in document order; open the menu | first is `#menu-button`; with the menu open, `elementFromPoint` at each item's centre returns that item (header z-index over `main`); `#app-menu` rect inside the viewport |
| HMI2 | the menu fits the viewport at narrow widths | 320×640, 390×800, 780×800 | open | `#app-menu` left ≥ 0 and right ≤ `innerWidth`; every item height ≥ 44px |
| HMI3 | (A2) Left-handed is hidden exactly at ≤780px, in CSS and in the keyboard model | 780×800, then 781×800 (two frames) | open with `ArrowUp` | 780: `#mi-hand` computed `display: none`, focus `#mi-letters`, `ArrowUp` → Mountain. 781: displayed, focus `#mi-letters`, `ArrowUp` → `#mi-hand`. Covers the real `matchMedia` default (MN8) agreeing with the CSS |
| HMI4 | (A2) crossing the breakpoint while Left-handed has focus moves focus to Quick keys | 1100×900 → resize iframe to 400×800 | open, `End`, `ArrowUp`, resize, wait for `matchMedia` change | focus `#mi-letters`; menu open; `#sr-live` text unchanged |
| HMI5 | game shortcuts are suppressed while a menu item has focus, with the real listeners | 1100×900 | select cell (non-given) via `SELECT_CELL`, focus it; focus `#menu-button`; `Enter` (keyboard open); then on the focused item: `'5'`, `'p'`, `'c'`, `Backspace`, `ArrowRight`, `Home`, `{z,ctrl}`, **(A1)** `'m'` | `state.selected` unchanged by the keyboard open (fspec §4.2); after the keys: entries, pencil, `inputMode`, `selected`, coach state and undo stack identical to the snapshot; focus moved to Coffee Shop on `'c'`; **(A1)** to Minimalist on `'m'` (from Statistics, after `Home`); menu still open |
| HMI6 | a pointer click on the menu button deselects; outside clicks route focus | 1100×900 | select a cell; `#menu-button.click()`; then (a) focus + click a cell; reopen; (b) click a number pad digit; reopen; (c) click `main` empty area | `selected === null` after opening; (a) menu closed, focus on the cell, cell selected; (b) closed, focus `#menu-button`; (c) closed, focus `#menu-button` |
| HMI7 | Reset through the menu by keyboard, confirmed | 1100×900 | enter a digit; select via state; focus button; `Enter`, `ArrowDown`×2, `Enter`; in the dialog `Tab` to Reset, `Enter` | dialog opened with Cancel focused; after confirm: entries cleared, `selected === null`, "Puzzle reset." announced, `activeElement` is `.sudoku-grid`, grid matches `:focus-visible` with computed `outline` 2px solid, offset 3px (R14); then `ArrowRight` → focus is `.cell[data-index="0"]`… after one frame, and that cell is selected (O4) |
| HMI8 | Statistics end to end | 1100×900 | set the board to `medium`; open menu; activate Statistics; press `'5'` with a cell still selected via state; Escape | dialog `role=dialog` labelled "Statistics"; focus `#stats-close`; `readStats` (repaired regex) parses every row; the medium row's label contains "current level"; `'5'` entered nothing; after Escape: dialog closed, focus `#menu-button`, menu closed |
| HMI9 | New Puzzle clicked with no progress: focus stays while generating, then the grid | 1100×900 | focus `#btn-new`; pointer click (`MouseEvent` with `detail: 1`); record `activeElement` synchronously; wait for a new puzzle id | during: `#btn-new`; after: `.sudoku-grid`, `selected === null` |
| HMI10 | New Puzzle over progress: confirm returns to New Puzzle, load moves to the grid; cancel returns to New Puzzle | 1100×900 | enter a digit; pointer-click `#btn-new`; confirm. Separately: cancel | confirm: focus `#btn-new` while generating, grid after load. Cancel: focus `#btn-new`, no request (puzzle id unchanged after 500 ms) |
| HMI9K | New Puzzle pressed by keyboard with no progress: focus stays on New Puzzle after load | 1100×900 | focus `#btn-new`; keyboard press (`click()`, `detail` 0); wait for a new puzzle id | after: `#btn-new`, `selected === null` |
| HMI10K | New Puzzle pressed by keyboard over progress | 1100×900 | enter a digit; keyboard-press `#btn-new`; confirm | focus `#btn-new` while generating and after load |
| HMI11 | the load guard keeps an open menu open | 1100×900 | click `#btn-new` (no progress), then in the same task focus `#menu-button` and `Enter` | after the new puzzle lands: menu still open, focus on a menu item, `#mi-share` without `aria-disabled` |
| HMI12 | Share and Reset are disabled before the first puzzle and enable live | 1100×900 | open the menu immediately after the frame loads, **before** `waitForPuzzle` (fresh boot, empty cache, Hard tier so generation outlasts the open); `Enter` on Reset | while `puzzle === null`: both `aria-disabled="true"`, Reset activation opens no dialog and keeps focus. Then `waitForPuzzle`: attribute removed with the menu still open. If the puzzle arrives before the menu opens, retry the boot up to 3 times; fail if the precondition is never met (no `this.skip()`) |
| HMI13 | Difficulty path: load returns to the selector; a load closes an open menu (O3) | 1100×900 | (a) change `#difficulty-select` to `easy` via `change` event; wait for load. (b) change again, then in the same task open the menu by keyboard; wait for load | (a) focus `#difficulty-select`. (b) menu closed (`focusin` rule), focus `#difficulty-select` |
| HMI14 | busy Cancel returns focus to its origin | 1100×900 | Nightmare tier, fresh cache. (a) focus `#btn-new`, click; wait (≤ 20 s) for `.busy-cancel` to be focused; click it. (b) change the selector to Nightmare; wait for `.busy-cancel`; focus and click it | (a) focus `#btn-new`; "Puzzle search cancelled." announced. (b) focus `#difficulty-select`. If the search finishes before Cancel appears (3 s delay), retry up to 3 requests; fail if never observed |
| HMI15 | a programmatic confirmation over the open menu returns focus to the menu button | 1100×900 | open menu, `ArrowDown`; import `/js/ui/dialog.js` **inside the frame** (`frame.contentWindow.eval("import('/js/ui/dialog.js')")`, same module instance) and call `open({...})`; Escape | menu closed before the dialog takes focus; Cancel focused; after Escape focus `#menu-button` (wiring of `beforeOpen` → `closeMenu({focusButton})`) |
| HMI16 | a confirmation over the Statistics dialog closes Statistics first (O1) | 1100×900 | open Statistics via the menu; open a dialog as HMI15; Cancel | Statistics closed when the confirmation shows; one backdrop visible; after Cancel focus `#menu-button` |
| HMI17 | the win state with the menu open closes it and focuses New Puzzle | 1100×900 | seed a game one cell from solved (`seedSavedGame`); open menu by keyboard; dispatch the final `ENTER_DIGIT` via `gsOf(frame)` (dev-tools path, fspec §11) | menu closed; after a frame focus `#btn-new` |
| HMI18 | theme and Left-handed from the menu keep the menu open and the game intact | 1100×900 | snapshot state; open; activate Coffee Shop, then `#mi-hand` | body `theme-coffee`, "Theme changed to Coffee Shop." announced; `data-hand="left"` and `#numpad-root` left of the grid on the next frame; menu open; focus `#mi-hand`; game state equal to the snapshot; undo stack unchanged. Finally `Tab` → menu closed, focus `#difficulty-select` (real `nextFocus`) |
| HMI19 | wide layout: the pad's top is the grid's top in both hands and every theme | 1100×900 | for each of 5 themes × {right, left} | `#numpad-root` top − `.sudoku-grid` top within ±1px; left-hand: `.right-col` right ≤ `.grid-wrapper` left; right-hand: the reverse; tool rows: `#btn-mode`/`#btn-undo`, `#btn-coach`/`#btn-clear`, `#btn-hint`/`#btn-erase-all` tops equal (subgrid) |
| HMI20 | narrow layout stacks cluster, grid, pad identically in both hands | 400×800 | both hands | `.next-game` bottom ≤ grid top ≤ grid bottom ≤ `#numpad-root` top; `#btn-new` and `#difficulty-select` displayed |
| HMI21 | Coffee focus indicators on the page backdrop reach 3:1 (R15) | 1100×900 | Coffee; `.focus()` each of `#btn-check` (shown tier) or a digit button, `#btn-new`, `#difficulty-select`, `.sudoku-grid` | each matches `:focus-visible` (select: `:focus`); `outline-color` is `rgb(201, 169, 122)`; `contrast(outline, worst stop of body's computed background-image gradient) ≥ 3`. Dialog Close in Coffee keeps the accent (`rgb(139, 69, 19)`) |
| HMI22 | indicators on the page backdrop reach 3:1 in the other four themes | 1100×900 | same elements × Minimalist, School, Terminal, Mountain | contrast ≥ 3 against the worst background stop |
| HMI23 | a focused disabled menu item keeps a full-strength ring in every theme (vspec §8.5) | 1100×900 | each theme: open the menu, **then** set `aria-disabled="true"` on `#mi-share` (opening resyncs it), focus it | item computed `opacity: 1`; each child `opacity` 0.38 (hint 0.3); `contrast(box-shadow ring colour, item background) ≥ 3` |
| HMI24 | the grid ring is keyboard-only by rule | 1100×900 | scan `document.styleSheets` of the frame | a rule `.sudoku-grid:focus` sets `outline-style: none`; a rule `.sudoku-grid:focus-visible` sets 2px solid accent, offset 3px (pointer behavior itself is a manual check, §5) |

**(A1) Global shortcut.** All at 1100×900. "Opens" as in §2.1 M. Wrap `r.gs.dispatch` with a
counter around the M press where "dispatches nothing" is stated. "Ignored": `menuOpen()`
false, focus and `snapshot(gs)` unchanged, not prevented.

| ID | Name | Arrange / Act | Expected |
|---|---|---|---|
| HMI25 | (A2) the menu button declares the shortcut once mounted, not in the source | fetch `/index.html` and parse it; and boot the app | source: no element has `aria-keyshortcuts`; after mount: only `#menu-button`, with `"M"`; named "Menu" in both |
| HMI26 | M opens the menu from every kind of focus | loop, Escape between: `body` (blurred); `#btn-new`; `#btn-mode`; `.sudoku-grid`; `#menu-button`; a notice's Dismiss (`show('x')` on the frame's own `notice.js` instance, imported as HMI15 does) | each opens and dispatches nothing; `snapshot` unchanged; Escape → `#menu-button`; the notice is still shown after its case |
| HMI27 | M keeps the cell selection | `SELECT_CELL` + focus an empty cell with a digit elsewhere on the board; `m`; Escape. Repeat with `{M, shiftKey}` | opens; `selected`, entries and undo unchanged by M and by Escape; the cell keeps `.selected`; focus `#menu-button` after Escape |
| HMI28 | M leaves an active coach session alone | `seedKiddie`; boot; click `#btn-coach`; assert `coachSession !== null` (no skip); focus a coached cell so the panel opens; `m`; Escape | opens; `state.coachSession` is the **same object** (`===`; `snapshot` loses Sets); `#coach-panel-wrap` still `.open`; `#coach-overlay` still `.visible`; `#btn-coach` still `.coaching` |
| HMI29 | M opens the menu before the first puzzle | HMI12's boot and bounded retry (3 boots, then fail, no skip), opening with `m` on `body` instead of Enter | while `puzzle === null`: opens; Share and Reset `aria-disabled="true"`. After `waitForPuzzle`: still open, both enabled |
| HMI30 | M opens the menu while generating, from body and from busy Cancel | HMI14(a) setup (`seedKiddie` nightmare, stalled worker, `untilCancelShows` with New Puzzle focused); Cancel focused: `m`; Escape; blur; `m`; Escape; click Cancel | opens both times; `state.generating` stays `true`; Cancel still shown; Share not disabled; Escape → `#menu-button`; after Cancel, "Puzzle search cancelled." |
| HMI31 | M opens the menu in the win state | HMI17's one-from-solved seed; solve; wait until focus is `#btn-new` (the banner's frame must run first); `m`; wait two frames | opens and stays open; `won` still `true`; Share and Reset enabled |
| HMI32 | M is left to the Difficulty selector and the share-link field | (a) focus `#difficulty-select`; `m`. (b) stub `navigator.clipboard` to reject, `clickMenuItem` Share, wait for `#share-link-field` focused; `m`. Control: focus `#btn-new`; `m` | (a) ignored; value unchanged; no request (`generating` false, same puzzle id). (b) ignored; value unchanged, notice shown. Control opens |
| HMI33 | M is ignored while a confirmation is open, wherever focus is | enter a digit; click `#btn-new` (the real confirmation). `m` with focus on `#modal-cancel`; on `#modal-confirm`; on `body` (`active().blur()`). Then focus Cancel, Escape; `m` | ignored ×3 with `#modal-backdrop.open` still present and the puzzle id unchanged; after Escape, M opens (guard not latched) |
| HMI34 | M is ignored while Statistics is open, wherever focus is | open Statistics through the menu. `m` with focus on `#stats-close`; on `body` (`blur()`). Then focus Close, Escape; `m` | ignored ×2 with `#stats-backdrop.open` still present; after Escape, M opens |

**(A2) Quick keys.** Off is set through the menu or the cookie.

| ID | Name | Arrange / Act | Expected |
|---|---|---|---|
| HMI35 | turning quick keys off and on again, in the real app | 1100×900; cell selected; keyboard open, `End`, Enter | announcement and cookie; menu open, focus on the item; `aria-keyshortcuts` absent; game snapshot unchanged. Escape; `p`, `c`, `m` (and upper case) from `body`, a cell, the menu button: nothing, unprevented. Digit and arrow act. Pen/Pencil, Coach and menu buttons work. On again: attribute back, `p`, `c`, `m` act |
| HMI36 | the choice persists | cookie `off`: boot; toggle on; boot again; cookie `sideways`: boot | off at startup (no attribute, unchecked, `m` ignored); on after; on |
| HMI37 | the item is shown and usable when narrow | 400×800, 780×800, 781×800 | `#mi-letters` displayed, inside the viewport and unobscured; `#mi-hand` displayed only at 781; a click toggles it |

CT-KB4 (`integration/coach.test.js`): `c` and `C` off start no session and are not prevented;
the Coach button still does. Control: on, `c` starts one.

HMI34's Close case passes even without the hook, because the Statistics backdrop stops
propagation; **the `body` case is the one that proves `isStatsOpen()`**. Return focus to
Close before Escape: Escape on `body` does not close Statistics (aspec §18, not A1's).
`untilCancelShows`, `stallGeneration` and `openConfirmation` are local today; lift them to
the `describe` as needed.

Contrast helper: reuse `contrast()` exported from `integration/sharing.test.js` (move it to
`_app.js` if a second file needs it). The worst stop is parsed from every `rgb()/rgba()` in
`getComputedStyle(body).backgroundImage`, falling back to `backgroundColor`.

### 3.2 `integration/system.test.js` (extended)

| ID | Name | Size | Flow | Expected |
|---|---|---|---|---|
| HMS1 | (A2) a keyboard-only player uses every menu action | 1100×900 | wait for puzzle; focus `#menu-button` (first Tab stop); `ArrowUp` → Quick keys, `ArrowUp` → Left-handed, Enter; `Home`, `'c'`, Enter (Coffee); `Escape`; Enter → Statistics; Escape; Enter, `'s'` → Share (clipboard stubbed to fail), Enter → link field focused and selected; Dismiss; Enter, `'r'` → Reset, Enter, Enter on Reset; `Tab` from the grid | each step's focus per fspec §8.1; final: left-hand layout, Coffee, board reset, focus on the grid, then the first non-grid Tab stop is the first enabled digit button; no game state changed except by Reset |
| HMS2 | a pointer player opens, uses and dismisses the menu | 390×800 (narrow, real touch-sized layout) | click menu button; click School; click outside on a cell; click menu, click Statistics…; click Close; click menu, click Reset puzzle…, click Cancel | School applied with the menu open; outside cell click closes and selects the cell; Statistics shows and closes to `#menu-button`; Reset cancel → `#menu-button`, board unchanged; `#mi-hand` never displayed (A2) |
| HMS3 | (A1) a keyboard player works through the menu with M | 1100×900 | select and focus an empty cell; `m`; `m`, `m`, Enter (Mountain); Escape; `m`; Enter (Statistics); `m`; Escape; `m`; `r`, Enter (Reset); `m`; Escape | every opening lands on Statistics; Mountain applied; M does nothing in either dialog; each Escape → `#menu-button`; selection and entries unchanged throughout |

### 3.3 Repaired existing tests that also contribute coverage

Specified in aspec §13 and owned by the Implementor; listed here only for the coverage map.
A17 (Reset cancel → menu button), GF8 and reset-after-win (Reset via the menu), SHR29–37
(Share through the menu; SHR32 exercises `share`'s `returnFocus` closure in `main.js`),
SYS4 (theme items), SYS5/SYS7–SYS10 (Left-handed item, DOM order, narrow hide), DVI side-by-side
and DVI24 (menu items under dev mode), `_app.js` `readStats` regex, `arch.test.js` additions.
**Silent-skip hazard (aspec §13):** A17, GF8 and SYS4 currently `this.skip()` when their
element is missing; the QE Test Writer checks the run reports them as passed, not pending.

### 3.4 Trusted-input checks (A1, Test Runner)

Playwright `page.keyboard` / `page.mouse` in headless Chromium against the served app,
1280×1000, as in `test-summary-hamburger-menu.md` §3. Scratch script, not committed; results
go in the A1 test summary. These are exit-gate checks: all must pass, none counts toward
coverage. Playwright sets `repeat` on a second `keyboard.down` without an `up`.

| ID | Check | Expected |
|---|---|---|
| HMT1 | Fresh load, nothing focused; full press of `m` (keydown, keypress, keyup) | menu open on `#mi-stats`; focus still there after 200 ms (the opening key never reaches type-ahead) |
| HMT2 | Mouse-click an empty cell; press `m`; Escape | cell selected before, during and after (no synthesized click); focus `#menu-button` at the end |
| HMT3 | Hold: `down('m')` ×8, `up('m')`. Escape. Then Escape while held: `down('m')` ×2, press Escape, `down('m')` ×3, `up` | first hold ends open on `#mi-stats`; second ends closed with focus `#menu-button` |
| HMT4 | Board and selector at Easy, no progress; focus `#difficulty-select`; press `m` | menu never opens; the browser's type-select picks Medium and starts a new puzzle; focus on the selector after load |
| HMT5 | Progress on the board; click New Puzzle; press `m` with Cancel focused; mouse-click the dialog's body text (assert `activeElement` is `body`); press `m` | nothing both times; dialog open. Escape then `m` opens |
| HMT6 | Open Statistics; press `m` on Close; mouse-click the dialog text (assert `activeElement` is `body`); press `m` | nothing both times; dialog open. Click Close, then `m` opens |
| HMT7 | Open the menu by `m`; End; right-click empty page area (assert `activeElement` is `body` and menu open, O7); press `m` | menu stays open; focus `#mi-stats` |
| HMT8 | From `body`: `Control+m`, `Alt+m`, `Meta+m`; then `Shift+M`; then `M` without Shift (Caps Lock equivalent), Escape between | first three: not open, and `defaultPrevented` false on a `window` keydown probe; last two open |
| HMT9 | `?dev=1`: click `#dev-load-input`, type `m`; the same in `#dev-gen-seed`. Separately: Share with the clipboard refused, press `m` in `#share-link-field` | the textarea and input receive `m`; link value unchanged; menu never opens. Outside the fields, `m` opens |
| HMT10 | Accessibility tree (CDP `Accessibility.getFullAXTree`) | the Menu button node exposes `keyshortcuts` = `M`, name "Menu" |

**(A2)** Same harness; 1280×1000 unless stated:

| ID | Check | Expected |
|---|---|---|
| HMT11 | Mouse: open, click Quick keys; click again | toggles; menu open, focus on the item |
| HMT12 | Keyboard: `m`, `End`, Space; Escape | off; focus `#menu-button` |
| HMT13 | Off: `p`, `c`, `m` | nothing; `defaultPrevented` false on a `window` probe. Digit, arrows, Backspace, Home, Ctrl+Z act; type-ahead `m` works |
| HMT14 | Reload while off; then on and reload | persists both times; AX tree Menu node has `keyshortcuts` only when on |
| HMT15 | 390×800 and a short 800×400 viewport | item visible and clickable (scrolled to when short); no horizontal overflow |
| HMT16 | Tab, Enter on Pen/Pencil, Coach and menu buttons while off | all act |

HMT9: expand the panel's `<details>` tools first, and finish with `?dev=0`. In HMT5/HMT6
an unmet `activeElement` precondition fails the check; it is not skipped.

---

## 4. Coverage Map

Branches are taken from the aspec. Before sign-off the Test Writer re-derives them from the
actual code with c8 (`npx c8 report --reporter=html --include='js/**' --exclude='js/tests/**'`
after the `CodeCoverageV2.md` §6 URL rewrite) and adds a test for any implementation branch
not listed here (defensive `?.`, default parameters). A branch that cannot be reached is
reported to the Orchestrator for removal from the code, not left uncovered.

### 4.1 `menu.js`

| Decision point | Arm A → tests | Arm B → tests |
|---|---|---|
| `hooks.media` injected vs default `matchMedia` | MN1 ff. (injected) | MN8, HMI3 (default) |
| `_open(which)` first vs last | MN10–13 | MN14, MN15 |
| `_visibleItems` narrow vs wide | MN15, MN34, MN45 | MN14, MN33, MN44 |
| `_focusItem` previous `_current` null vs set | MN10 | MN30, MN37 |
| `close` not open → return | MN54, MN95 | MN50 |
| `close` `focusButton` true vs false | MN50, MN53 | MN55, MN93, MN100 |
| button `click` closed vs open | MN10 | MN17 |
| button keydown Enter/Space/ArrowDown vs ArrowUp vs other | MN11–13 | MN14/15; MN16 (other: not prevented) |
| … closed vs open, for Enter/Space | MN11, MN12 | MN18 |
| … open, ArrowDown/ArrowUp (no toggle) | MN19 | — |
| menu keydown: ArrowDown wrap vs not | MN31 | MN30 |
| ArrowUp wrap vs not | MN32 (from first) | MN32 (from Reset) |
| Home / End | MN33, MN34 | |
| Enter / Space → activate | MN80, MN86 | MN85, MN88 |
| Escape | MN50 | |
| Tab: Shift vs not | MN53 | MN51 |
| Tab: `nextFocus()` element vs null | MN51 | MN52 |
| ArrowLeft / ArrowRight | MN36 | |
| printable: `key.length === 1` | MN40 | MN48 |
| … `ctrlKey` / `metaKey` / `altKey` (each operand) | MN47 ×3 | MN40 |
| type-ahead match after current vs wrapped vs none | MN40 (first two), MN41 | MN40 (third), MN42, MN43; none: MN45, MN46 |
| fall-through key not prevented | MN48, MN62 | |
| `stopPropagation` (unconditional; asserted) | MN60, MN61 | |
| pointermove: `pointerType === 'mouse'` | MN70 | MN72 |
| … target is an item | MN70 | MN73 |
| … item is `_current` | MN71 | MN70 |
| item click: on an item vs not | MN74 | MN75 |
| `_activate`: Statistics | MN80, MN81 | |
| … Share/Reset disabled vs enabled | MN83, MN85 | MN82, MN84 |
| … Share vs Reset | MN82 | MN84 |
| … theme current vs not | MN87 | MN86 |
| … Left-handed | MN88 | |
| `_syncChecked`: value === current | MN20 | MN20 (others) |
| … `isLeft()` | MN21 (true) | MN21 (false) |
| `_syncDisabled`: puzzle null vs set | MN22, MN91 | MN23, MN90 |
| `changed` relevant keys vs not | MN90, MN93 | MN92 |
| … `won` changed and `state.won` | MN93 | MN94 (false); MN90 (not changed) |
| `focusin`: open vs closed | MN100 | MN102 |
| … target inside vs outside root | MN101 | MN100 |
| document `click`: open vs closed | MN103 | MN107 |
| … target inside vs outside root | MN75, MN17 | MN103 |
| … `activeElement` body / null / in `#app-menu` / elsewhere | MN103 / MN105 / MN104 | MN106 |
| `_onMediaChange`: open | MN110 | MN112 |
| … narrow | MN110 | MN113 |
| … `_current === _handItem` | MN110 | MN111 |
| (A1) `_onShortcut`: key `m` / `M` / neither | MN120 / MN121 | MN129 (incl. no `key`) |
| (A1) … `ctrlKey`, `metaKey`, `altKey`, `repeat` (each operand) | MN125 ×3, MN126 | MN120 |
| (A1) … form-control target vs not | MN127 ×4 | MN120, MN122 |
| (A1) … `modalOpen()` true vs false | MN128 | MN120 |
| (A1) type-ahead `!e.repeat` | MN40 (not repeat) | MN133 (repeat) |
| (A2) `_activate`: Quick keys | MN139 | MN88, MN86 |
| (A2) `_onShortcut`: `letterShortcuts.isOn()` | MN120 | MN141 |
| (A2) `_syncChecked`: letters on vs off (attribute set / removed) | MN139, MN140 | MN139, MN140 |

### 4.2 `requestFocus.js`

| Decision point | Covered by |
|---|---|
| origin new-puzzle vs difficulty | RQF1–15 vs RQF16–27 |
| status switch (each of 6 + default) | loaded RQF1/16; cancelled RQF6/18; fallback-declined RQF8/19; failed RQF12/20; replaced & needs-accept-fallback RQF28; default RQF29 |
| *nowhere*: `activeElement` null / body / neither | RQF4, RQF14, RQF27 / RQF3, RQF9, RQF13, RQF21–23 / RQF5, RQF11, RQF15 |
| *on Cancel*: has `busy-cancel` vs not | RQF2, RQF7, RQF12, RQF18–20, RQF32 / RQF5 |
| *on New Puzzle* (loaded, fallback-declined) | RQF1, RQF8 / RQF5, RQF10 |
| `doc` default | RQF30 |
| target getter null (`?.`, if present) | RQF31 |

### 4.3 `stats.js`

| Decision point | Covered by |
|---|---|
| `statsMap` null vs set | US21 vs US7 |
| row is current vs not (class and label template) | US7 (both arms) |
| no current row (null puzzle, Unrated) | US8, US9 |
| `changed` relevant vs not | US10, US4 vs US5 |
| `!tbody` guard (if kept) | US22 vs every render |
| `close` not open → return | US17, US18 vs US12 |
| keydown Escape / Tab (either shift) / other | US13 / US14 / US16 |
| return-focus element set vs cleared (`?.`, if present) | US12 vs US18 |

### 4.4 `share.js`

| Decision point | Covered by |
|---|---|
| `share()` puzzle null guard | SH17 vs SH18 |
| copy ok vs failed | SH18 vs SH19 |
| `onDismiss` → `returnFocus()` | SH19, SHR32 |
| action `NEW_PUZZLE` vs other | SH21 (both) |
| `copy` / `getHref` defaults | repaired SH16 (defaults) vs SH18 (injected) |
| `buildShareUrl` (unchanged) | repaired SH1–SH4 |

### 4.5 `themes.js`, `handedness.js`

| Decision point | Covered by |
|---|---|
| `currentTheme` found vs `?? DEFAULT_THEME` | UT9 vs UT10 |
| `THEME_OPTIONS` mapping (no branch; `DISPLAY_NAMES[c]`) | UT8 |
| `toggleHandedness` ternary | UH20 vs UH21 |

### 4.6 `dialog.js`

| Decision point | Covered by |
|---|---|
| options object omitted vs supplied | UD16 vs UD14 |
| `beforeOpen` default `null` vs function (`?.()`) | UD17, UD1–13 vs UD14, UD15 |
| (A1) `isOpen` (no branch; both results) | UD18 (`false`, `true`) |

### 4.7 `foreground.js`

| Decision point | Covered by |
|---|---|
| `startNew` `onOutcome` default vs supplied | FG47 vs FG42–46 |

### 4.8 `keyboard.js`

| Decision point | Covered by |
|---|---|
| arrow: `activeElement === grid` | UK17, UK19 vs UK18, UK20 |
| rAF: `selected !== null` (if added) | UK17 vs UK19 |
| pre-existing arrow guard arms | existing UK tests (unchanged) |

### 4.9 `controls.js`, `numpad.js`

Markup-only changes; no new branches. UC20–UC22 and UN16–UN20 pin the structure;
existing UC/UN tests keep their arms.

### 4.10 Observable-only (CSS and markup)

`index.html`, `css/menu.css`, `base.css`, `grid.css`, `controls.css`, `stats.css` are
outside c8's scope. Behavioral coverage: HMI1–4, HMI19–24, HMS2, repaired SYS5/8/9/10.
**(A1)** `aria-keyshortcuts`: HMI25, HMT10.

### 4.11 `main.js` (changed lines only)

| Change | Covered by |
|---|---|
| New Puzzle handler: `_isInProgress` true vs false | HMI10 vs HMI9 |
| `_startFrom('new-puzzle' …)` / `_startFrom('difficulty' …)` and the `onOutcome` closure | HMI9–11, HMI14a / HMI13, HMI14b |
| `CHANGE_DIFFICULTY` branch's new call | HMI13 |
| `mountDialog` `beforeOpen` closure | HMI15, HMI16, every confirmation |
| menu hooks: `onStatistics`, `onShare`, `onReset`, `themes.apply`, `themes.current`, `hand.isLeft`, `hand.toggle`, `nextFocus` | HMI8, SHR29, HMI7, HMI18 (incl. `Tab` → `nextFocus`), HMS1 |
| `share` `returnFocus` closure | SHR32 (repaired), HMS1 |
| `_confirmReset` `onConfirm` → `gridEl.focus()` | HMI7, HMS1 |
| `createRequestFocus` getters (`newPuzzle`, `difficulty`, `grid`) | HMI9, HMI13, HMI14 |
| removed `?.` on `#btn-new`, removed `_afterNewPuzzle` | — (verify absent in review) |
| (A1) `modalOpen`: `isDialogOpen()` true / `isStatsOpen()` true / both false | HMI33 / HMI34 (`body`) / HMI26 |

The c8 HTML report for `main.js` is reviewed line by line: every line and branch in the
diff against `main` is executed. Pre-existing uncovered blocks (honest-fallback confirm,
`CodeCoverageV3.md` §2) stay as documented exceptions.

### 4.12 Traceability — A1 requirements

Every row of the fspec §9.2 table, then the other A1 passages.

| Requirement | Unit | Integration / system | Trusted |
|---|---|---|---|
| §9.2 menu closed, focus anywhere but a form control, or on nothing | MN120, MN122 | HMI26, HMS3 | HMT1 |
| §9.2 focus on the closed menu button | MN123 | HMI26 | — |
| §9.2 form control | MN127 | HMI32 | HMT4, HMT9 |
| §9.2 a menu item has focus; §9.1 | MN132, MN60 | HMI5, HMS3 | HMT1 |
| §9.2 a dialog is open, wherever focus is (O5) | MN128 | HMI33, HMI34, HMS3 | HMT5, HMT6 |
| §9.2 Ctrl, Cmd or Alt (O8) | MN125 | — | HMT8 |
| §9.2 auto-repeat; §4.4 (O6) | MN126, MN131, MN133, MN134, MN137 | — | HMT3 |
| §9.2 Shift, Caps Lock | MN121 | HMI27 | HMT8 |
| §9.2 before first puzzle / generating / win | MN130 | HMI29 / HMI30 / HMI31 | — |
| §9.2 selection unchanged; §4.2 | MN120, MN123 | HMI27 | HMT2 |
| §9.2 Escape → menu button | MN124 | HMI26 | HMT2 |
| §4.1 `aria-keyshortcuts` | — | HMI25 | HMT10 |
| §11 menu open, focus outside it (O7) | MN135, MN136 | — | HMT7 |
| §11 active coach session | — | HMI28 | — |
| §11 opening while any dialog is open | MN128 | HMI33, HMI34 | HMT5, HMT6 |
| §11 screen-reader browse mode | not testable here (§5 item 15) | | |
| type-ahead target (O9) | MN42, MN132 | HMI5 | — |

### 4.13 Guard-deletion table — A1

Each deletion must fail at least one listed test. The Test Writer applies each once, in a
scratch copy of the repo rather than the shared tree, and reports any that survives.

| Delete or change | Fails |
|---|---|
| `_onShortcut` registration | MN120 |
| the `'m'` operand / the `'M'` operand (key not accepted) | MN120 / MN121 |
| the whole key test (any key opens) | MN129 |
| `ctrlKey` / `metaKey` / `altKey` / `repeat` in `_onShortcut` | MN125 (one single-modifier case each; the AltGr case detects neither on its own) / MN126 |
| `INPUT` / `SELECT` from `FORM_TAGS` | MN127 (one case each), HMI32 |
| `TEXTAREA` from `FORM_TAGS` | MN127 only (HMI32 has no textarea) |
| `modalOpen()` from the guard | MN128, HMI33, HMI34 |
| `modalOpen` evaluated at mount instead of at press | MN128 control |
| `preventDefault` in `_onShortcut` | MN120 |
| `_open('first')` → `_open('last')` or a toggle | MN120 / MN135, MN136 |
| adding an `_opened` early return | MN135, MN136 |
| adding a `state.puzzle` / `generating` / `won` guard | MN130, HMI29–HMI31 |
| `stopPropagation` in `_onMenuKeydown` | MN60, MN132 (focus returns to Statistics) |
| `!e.repeat` in type-ahead | MN131, MN133 |
| `preventDefault` on a repeated letter | MN133 |
| repeat guard widened to all menu keys | MN134 |
| `isOpen` always `false` / always `true` in `dialog.js` | UD18, HMI33 / UD18, HMI26 |
| `isDialogOpen()` from the `main.js` hook | HMI33 (all three focus positions) |
| `isStatsOpen()` from the `main.js` hook | HMI34 (`body` case only) |
| the `modalOpen` hook itself | HMI26 |
| (A2) adding `aria-keyshortcuts` to `index.html` | HMI25 |

### 4.14 Coverage and guard deletions — A2

| Decision point | Covered by |
|---|---|
| `letterShortcuts.js`: cookie `off` vs not; `on` ternaries; `shouldAnnounce` | ULS1–ULS7 |
| `keyboard.js` `letterShortcutsOn()` | UK25 (both) |
| `coach.js` `letterShortcutsOn()` | CT-KB4 (both) |
| `main.js` init and hook | HMI35, HMI36 |

| Delete or change | Fails |
|---|---|
| gate in `keyboard.js` / `coach.js` / `menu.js` | UK25 / CT-KB4 / MN141; HMI35 all three |
| gate placed after `preventDefault` | UK25 / CT-KB4 / MN141 |
| `aria-keyshortcuts` removal / setting | MN139 / MN139, MN140, HMI25 |
| `_syncChecked` at mount | MN140 (on case), HMI25, HMI36 |
| `initLetterShortcuts()` in `main.js` | HMI36 |
| `!== 'off'` → `=== 'on'` | ULS1, ULS3, HMI36 |
| `#mi-letters` hidden when narrow (CSS or `_visibleItems`) | HMI37 / MN15 |
| `_visibleItems` no longer drops `#mi-hand` | MN34, MN8, HMI3 |

---

## 5. Gaps and Risks

1. **Pointer-focus suppression of the grid ring (R14) is not observable in-page.**
   Synthetic events are untrusted, so Chromium's `:focus-visible` heuristic treats every
   programmatic focus in the test page as keyboard-like (A39 relies on this). HMI7 proves
   the keyboard ring; HMI24 proves the `:focus { outline: none }` rule exists. "No ring after
   a mouse-activated Reset/New Puzzle" is a manual check with `scripts/devdrive.mjs`
   (real CDP mouse input) or a `visual-smoke.js` shot.
2. **"Keyboard open does not deselect" relies on no synthesized click.** In-page synthetic
   `keydown` never synthesizes a click, so HMI5 cannot fail for the wrong reason; the
   mechanism is pinned by MN11/MN12 (`defaultPrevented`). Confirm once with devdrive.
3. **Module singletons and accumulating document listeners (question for the
   Orchestrator).** `menu.js` registers document `focusin`/`click` listeners in `mount`,
   and every unit test mounts a fresh rig. If those listeners close over the `root` of
   their own mount, stale listeners from earlier tests will see the new rig's targets as
   "outside" and close its menu, failing tests in an order-dependent way. **Request:** the
   listeners must read module-level state (`_root`, `_open`), or `menu.js` exposes a
   test-only reset. Same consideration for `stats.js` if it adds any document listener.
   **Resolved (Orchestrator, 2026-11-27):** the implementation's document listeners read
   module-level state (`_opened`, `_root`, `_menu`), which `mount` resets; stale
   listeners act on the latest rig and are idempotent. No test-only reset. If a test
   observes order dependence, flag it as a production bug rather than adding a reset.
4. **Unreachable-by-input arms.** `activeElement === null` (MN105, RQF4/14/27) and the
   "open but focus elsewhere" click arm (MN106) need a stubbed `activeElement`; acceptable at
   unit level. The honest fallback (accepted/declined) is not seed-controllable through the
   UI; its focus policy is covered by RQF8–11/19/22/25 and FG45, consistent with the
   existing V3 exception.
5. **Timing-dependent integration tests.** HMI12 (before the first puzzle) and HMI14 (busy
   Cancel after its 3 s delay) race real generation. Both use cold, slow tiers and a
   bounded retry that fails, never skips. HMI11/HMI13b avoid races by acting in the same task
   as the click/change.
6. **Viewport.** All menu/cluster tests run at ≥1100 wide unless narrow is the point;
   HMI3 pins both sides of the 780px boundary. Do not run menu assertions in the 1px frames
   used by parts of `game-flows.test.js`.
7. **Clipboard.** HMS1 stubs `navigator.clipboard` in the app frame to force the
   fallback, per the sharing tspec precedent.
8. **Performance.** Nothing approaches 1 s (aspec §16): opening the menu, theme/hand swaps
   and the Statistics toggle are attribute/class changes over pre-rendered DOM. No
   performance test is added; HMI18 asserts the layout swap is visible on the next frame,
   which is far inside the budget.
9. **Out of scope, not tested:** game-key isolation in the confirmation dialog (aspec §18),
   `inert` on the page behind dialogs.

**A1 (2026-11-28)**

10. **M listeners do not stack.** aspec §14 says each rig mount adds another M listener.
    `_onShortcut` is one module-level function, so `addEventListener` ignores the repeated
    registration and it runs once. The §4.11 arrow listeners do stack. No test relies on
    either; the ban on call counts stands.
11. **The listener outlives `ui-menu.test.js`** on the shared unit page. No later file may
    dispatch `m` or `M` on that page outside a form control; none does today. Integration
    frames have their own document and are unaffected.
12. **Vacuous passes.** Most A1 checks assert that nothing happens. The positive-control
    rule (§1.2) and §4.13 exist for this; a Reviewer should reject an ignored-M test without
    its control.
13. **Synthetic M cannot drive browser defaults.** HMI32(a) cannot see the selector's
    type-select, nor text entry in a field; HMT4 and HMT9 do. HMT4's type-select on a closed
    select is platform dependent: Linux Chromium changes the value, macOS may open the popup.
    Run it on Linux.
14. **Races.** HMI29 uses HMI12's bounded retry, HMI30 uses HMI14's stalled worker. HMI31
    must wait for the banner's focus move: M pressed inside that one frame opens the menu,
    and the banner's focus to New Puzzle then closes it. That follows existing rules
    (focus outside closes) and is too short to be player-visible; not tested.
15. **Not automatable here:** screen-reader browse mode (fspec §11), physical Caps Lock and
    AltGr layouts (synthesized in MN121, MN125), and Firefox find-as-you-type (the runner is
    Chromium; `preventDefault` is asserted in MN120).
16. **Not tested, by choice:** M with a coach recap or error toast showing, and with each
    dev-tool confirmation. The recap and toast share no code with `_onShortcut`, and every
    confirmation goes through the `dialog.js` `open` that HMI33 exercises. Recorder silence
    follows from "dispatches nothing" (HMI26).
17. **Known, not A1's (aspec §18):** modified `P`/`C` act, Escape on `body` does not close
    Statistics, and the page behind a dialog is not inert. A1 tests must not assert fixes for
    these. No performance test: M is the §16 menu opening.

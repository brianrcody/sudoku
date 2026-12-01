# Manual Screen Reader Verification

**Date:** 2026-11-29
**Covers:** the menu, `M`, Quick keys (amendment A2) and both dialogs.
**Sources:** fspec-008 §4–§6, §8–§10; the announcement strings in `js/ui/`.
**Status:** Product Director pass done, accepted for V4 on 2026-11-30. Speech did not match
every expected result below; notably, A2 and A3 spoke only "Quick keys" and its state, not
the announcements. See `v5featureCandidates.md`. Expected results here come from the specs
and code, not from that pass; they have not been corrected to match it.

Part A is needed before the A2 commit. Part B completes the V4 close-out "Screen reader
test" item (`v4featureCandidates.md`).

## 1. What to Judge

Orca adds its own words (role, position, state), and their order and phrasing vary by version and
browser. Check that the **name**, **role**, **state** and **announcement** are right and in a
sensible order; do not expect a word-for-word match, except for the announcement strings.

| Problem | Verdict |
|---|---|
| Wrong, missing or stale name, state or announcement | Defect |
| Focus lands somewhere unexpected, or nothing is spoken after an action | Defect |
| Announcement cut off, or state and announcement in an odd order | Note it: the live region is assertive, and timing varies. Retry once |
| Orca takes `P`, `C` or `M` in browse mode | Expected (§3) |

## 2. Setup

1. Serve the repo root: `php -S localhost:8080`, then open `http://localhost:8080/`.
2. Use Firefox first. For a Chrome pass, close every Chrome window, then run
   `google-chrome --force-renderer-accessibility http://localhost:8080/`.
3. Make the window wider than 720px, so that Left-handed is shown.
4. Start Orca with `Alt+Super+S`. The same keys stop it.
5. Set Quick keys on and Left-handed off, and wait for a puzzle to load.

Settings are saved in cookies and games in the browser, so use a spare profile or private
window if you want to keep your game.

**Speech monitor.** Press `Orca+Shift+D` for an on-screen log of what Orca says. It is easier
to check than audio. Clicking the log moves focus out of the page.

**Live region only.** To see what the app sent, separately from what Orca spoke, run this in
the browser console before a check:

```js
new MutationObserver(() => {
  const t = document.querySelector('#sr-live').textContent;
  if (t) console.log(t);
}).observe(document.querySelector('#sr-live'), { childList: true, characterData: true, subtree: true });
```

Logged but not spoken points to Orca or the browser. Not logged points to the app.

## 3. Orca Essentials

`Orca` means Insert in the desktop layout and CapsLock in the laptop layout.

| Keys | Action |
|---|---|
| `Alt+Super+S` | Start or stop Orca |
| `Ctrl` | Stop speaking |
| `Orca+A` | Switch between browse and focus mode |
| `Orca+A` twice | Keep focus mode on (sticky) |
| `KP Enter` (laptop: `Orca+Enter`) | Where Am I: read the current item again |
| `Orca+Shift+D` | Speech monitor |
| `Orca+\` | Live region monitoring on or off. If announcements are missing, check this |
| `Orca+H`, then `Esc` | Learn mode: says what a key does |

**Browse and focus mode.** In browse mode Orca keeps single letters for navigation: `P` next
paragraph, `C` next combo box, `M` next landmark. The app never sees them, whatever Quick
keys is set to (fspec-008 §11). Use focus mode for every `P`, `C` and `M` check; sticky focus
mode is simplest. Orca should switch to focus mode by itself when the menu opens.

## 4. Part A: Quick Keys (before the A2 commit)

Start with Quick keys on. Open the menu from the menu button with Enter, then press `Q`.

| # | Do | Expect |
|---|---|---|
| A1 | Open the menu, press `Q` | "Quick keys", a check menu item, checked, in the group "Settings" |
| A2 | Press Space | Not checked, and "Quick keys off. P, C and M are inactive." Menu stays open, focus stays on the item |
| A3 | Press Space again | Checked, and "Quick keys on. P for pen or pencil, C for Coach, M for menu." |
| A4 | Press Space several times quickly | Ends on the right state, and the last announcement matches it |
| A5 | Turn it off. Escape. Focus mode; select a grid cell; press `P`, `C`, `M` | No mode change, no Coach, no menu. No app announcement |
| A6 | Still off: Tab to Pen/Pencil, Coach and the menu button, and activate each | Each works and is announced as usual |
| A7 | Still off: arrows, a digit, Backspace, `Ctrl+Z` on a cell | The board changes as usual. The app announces nothing for these keys; Orca may read the newly focused cell, or the changed cell's name |
| A8 | Still off: open the menu, press `M`, then `C` | Type-ahead: "Minimalist", then "Coffee Shop" |
| A9 | Turn it on. Escape. Focus mode; press `P`, then `C` on a cell | `P` switches mode but announces nothing (a known gap, fspec-008 §13 D5). Confirm by the Pen/Pencil button's name: "Switch to Pen mode" or "Switch to Pencil mode". `C` runs Coach, announced as "Coach: …" |
| A10 | Turn it on; move focus to the menu button | May speak the shortcut `M` (see below) |
| A11 | Turn it off, reload, move focus to the menu button | Never speaks `M`, including while the page loads |
| A12 | After A11, open the menu and press `Q` | Not checked: the setting persisted |
| A13 | Narrow the window to 720px or less; open the menu | Left-handed is never reached; `Q` still finds Quick keys |
| A14 | Judge the wording of both announcements | Clear, not too long, nothing cut off by the state change |

**A10 and the shortcut.** In Orca 50.3's code, a one-letter `aria-keyshortcuts` is treated as a
mnemonic. It is spoken only when Mnemonics is on in the speech preferences (on by default) and
the browser passes the attribute on. Silence in A10 is therefore not a defect by itself. To
check the attribute, inspect `#menu-button` in the browser's Accessibility panel or DOM: `M`
when on, absent when off. If A10 is silent, A11 proves nothing, so rely on that inspection.

## 5. Part B: Menu, `M` and Dialogs (V4 close-out)

### Menu

| # | Do | Expect |
|---|---|---|
| B1 | Tab to the menu button | "Menu", a button that opens a menu, collapsed. First Tab stop |
| B2 | Enter | Menu opens; "Statistics", with the group "Game". No app announcement for opening |
| B3 | Arrow Down through all items | Ten items, in order: Statistics, Share puzzle link, Reset puzzle, five themes, Left-handed, Quick keys. Headings are heard only as group names, once. No "…" is spoken |
| B4 | On a theme | Radio menu item; exactly one is checked; group "Settings, Theme" |
| B5 | Enter on another theme | "Theme changed to *name*."; checked state moves; menu stays open |
| B6 | Left-handed, Space, twice | "Left-handed layout on. Controls are left of the puzzle.", then "Left-handed layout off. Controls are right of the puzzle." |
| B7 | Escape | Focus on the menu button, collapsed |
| B8 | Open, then Tab | Menu closes; focus on "Select difficulty level" |
| B9 | Share puzzle | Focus on the menu button; "Link copied to clipboard." |
| B10 | Optional: clear site data, reload, open the menu before a puzzle loads | Share and Reset read as unavailable; Enter does nothing and says nothing |

### `M`

Use focus mode, with Quick keys on.

| # | Do | Expect |
|---|---|---|
| B11 | `M` on a grid cell | Menu opens on "Statistics" |
| B12 | `M` with a menu item focused | Type-ahead to a theme; menu stays open |
| B13 | `M` in the Difficulty selector | The menu does not open. The selector may pick Medium, which starts a new puzzle or asks first |
| B14 | `M` with a dialog open | Nothing |
| B15 | Browse mode: `M` | Orca moves to a landmark or says there are none; the menu does not open. Expected |

### Dialogs

| # | Do | Expect |
|---|---|---|
| B16 | Menu, Statistics | Dialog "Statistics"; focus on Close |
| B17 | Browse mode: read the table | "Game statistics by difficulty"; headers Level, Tried, Won. The current tier's row says "current level", unless the puzzle is unrated |
| B18 | Tab and Shift+Tab; click the dialog's text, then Tab | Focus stays in the dialog; the page behind is not reachable |
| B19 | Escape | Focus on the menu button |
| B20 | Menu, Reset puzzle | Dialog "Reset puzzle?", with "Your entries will be cleared."; focus on Cancel |
| B21 | Repeat B18 in this dialog | Same; only Cancel and Reset are reachable |
| B22 | Escape | Focus on the menu button; no announcement |
| B23 | Reset puzzle, then Reset | "Puzzle reset."; focus on the grid. An arrow key reads row 1, column 1 |

## 6. Recording Results

| Field | Value |
|---|---|
| Date, tester | |
| Browser and version | |
| Orca version (`orca --version`) | |
| Part A | |
| Part B | |

For each problem, record the check number, the mode (browse or focus), what Orca said (copy
it from the speech monitor), and what the console observer logged.

## 7. Limits

An Orca pass says nothing about NVDA, JAWS, VoiceOver or TalkBack, which differ in how they
handle live regions, menus and `aria-keyshortcuts`. It also does not test speech input, the
main WCAG 2.1.4 case for Quick keys. Digits stay active with Quick keys off; that is an
accepted gap (rspec-008 §5), not a finding.

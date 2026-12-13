/**
 * @fileoverview Global keyboard shortcut handler.
 *
 * Handles: digits 1–9, Backspace/Delete, arrow keys, P (pen/pencil toggle),
 * Home (select and focus the first cell), Escape (close dialogs). All dispatched via GameState.
 * Digit, erase, and arrow shortcuts are ignored while a text field has focus;
 * arrows are also ignored while a <select> has focus.
 * Keys held with Ctrl, Cmd or Alt are left to the browser, except Ctrl/Cmd+Z.
 * P is left to the browser while quick keys are off.
 */

import { close as closeDialog } from './dialog.js';
import { letterShortcutsOn } from './letterShortcuts.js';

/**
 * @param {HTMLElement} root - Unused; here for API consistency with other
 *   UI modules that use the root element.
 * @param {{ dispatch: function, getState: function }} gameState
 */
export function mount(root, gameState) {
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName ?? '';
    const inInput = ['INPUT', 'SELECT', 'TEXTAREA'].includes(tag);

    if (e.key === 'Escape') {
      closeDialog();
      return;
    }

    // Undo: Ctrl+Z (Win/Linux) or Cmd+Z (Mac). Single-level; no redo.
    if ((e.key === 'z' || e.key === 'Z') &&
        (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      // Text controls keep their native undo; a focused button has none to protect.
      if (inInput) return;
      const state = gameState.getState();
      if (state.undoSnapshot === null || state.won === true || state.generating === true) {
        return;  // do not preventDefault — leave native Ctrl+Z intact
      }
      e.preventDefault();
      gameState.dispatch({ type: 'UNDO' });
      return;
    }

    // Every other combination belongs to the browser or OS (Ctrl+P, Alt+Left, …).
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // Text fields keep their own digits, erase keys, and caret movement.
    const inTextField = tag === 'INPUT' || tag === 'TEXTAREA';

    // Home selects and focuses the first cell (index 0).
    if (e.key === 'Home') {
      if (inInput) return;
      e.preventDefault();
      gameState.dispatch({ type: 'SELECT_FIRST_CELL' });
      requestAnimationFrame(() => {
        const sel = gameState.getState().selected;
        if (sel !== null) {
          const grid = document.getElementById('grid-root')?.querySelector('.sudoku-grid');
          grid?.querySelector(`.cell[data-index="${sel}"]`)?.focus();
        }
      });
      return;
    }

    // P toggles pen/pencil only when focus is not on a form control.
    if ((e.key === 'p' || e.key === 'P') && !inInput && letterShortcutsOn()) {
      e.preventDefault();
      gameState.dispatch({ type: 'TOGGLE_MODE' });
      return;
    }

    if (inTextField) return;

    // Digit keys 1–9.
    if (e.key >= '1' && e.key <= '9') {
      const state = gameState.getState();
      if (state.selected === null) return;
      if (state.puzzle?.givens[state.selected] !== 0) return;
      e.preventDefault();
      const digit = parseInt(e.key, 10);
      if (state.activeMode === 'pen') {
        gameState.dispatch({ type: 'PEN_ENTER', digit });
      } else {
        gameState.dispatch({ type: 'PENCIL_TOGGLE', digit });
      }
      return;
    }

    // Erase.
    if (e.key === 'Backspace' || e.key === 'Delete') {
      const state = gameState.getState();
      if (state.selected === null) return;
      e.preventDefault();
      gameState.dispatch({ type: 'ERASE' });
      return;
    }

    // Arrow navigation.
    const arrowDir = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    }[e.key];

    // A focused selector keeps its arrows for choosing an option.
    if (arrowDir && tag !== 'SELECT') {
      // Only intercept when focus is in the grid or there is a selected cell.
      const grid = document.getElementById('grid-root')?.querySelector('.sudoku-grid');
      if (grid && (grid.contains(document.activeElement) || gameState.getState().selected !== null)) {
        e.preventDefault();
        gameState.dispatch({ type: 'ARROW_NAV', direction: arrowDir });
        // From the focused grid container itself, move DOM focus onto the newly
        // selected cell so the screen reader follows it (as Home does).
        if (document.activeElement === grid) {
          requestAnimationFrame(() => {
            const sel = gameState.getState().selected;
            if (sel !== null) grid.querySelector(`.cell[data-index="${sel}"]`)?.focus();
          });
        }
      }
    }
  });
}

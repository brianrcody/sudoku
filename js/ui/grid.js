/**
 * @fileoverview Sudoku grid renderer and cell event handler.
 *
 * Owns the `#grid-root` subtree. Renders all 81 cells and drives updates from
 * state `'changed'` events.
 */

import { rowOf, colOf } from '../util/grid.js';
import { iterate } from '../util/bitset.js';

const RELEVANT_KEYS = new Set([
  'puzzle', 'pen', 'pencil', 'selected', 'conflicts', 'incorrect', 'won',
  'coachSession',
]);

let _root = null;
let _gameState = null;
let _gridEl = null;
let _decorator = null;

/**
 * @param {HTMLElement} root - The `#grid-root` element.
 * @param {{ dispatch: function, getState: function, on: function }} gameState
 */
export function mount(root, gameState) {
  _root = root;
  _gameState = gameState;

  _gridEl = root.querySelector('.sudoku-grid');

  gameState.on('changed', ({ changed }) => {
    if ([...changed].some(k => RELEVANT_KEYS.has(k))) {
      _render(gameState.getState());
    }
  });

  _render(gameState.getState());
}

/**
 * Install a hook that runs at the end of every cell update, after the cell's
 * classes, accessible name, and content have been rebuilt. Whatever the hook
 * adds is therefore discarded by the next render and re-applied by the hook.
 * Used by developer mode; pass null to remove it. Re-renders immediately.
 *
 * @param {(function(HTMLElement, number, object): void)|null} fn - `(el, index, state)`
 */
export function setCellDecorator(fn) {
  _decorator = fn;
  refresh();
}

/** Re-render every cell from the current state. Requires `mount` to have run. */
export function refresh() {
  _render(_gameState.getState());
}

function _render(state) {
  if (!_gridEl) return;

  const existing = _gridEl.querySelectorAll('.cell');

  if (existing.length !== 81) {
    _buildGrid(state);
    return;
  }

  // Incremental update.
  for (let i = 0; i < 81; i++) {
    _updateCell(existing[i], i, state);
  }
}

function _buildGrid(state) {
  _gridEl.innerHTML = '';

  for (let i = 0; i < 81; i++) {
    const r = rowOf(i) + 1;
    const c = colOf(i) + 1;

    const el = document.createElement('div');
    el.className = 'cell';
    el.dataset.index = i;
    el.dataset.row = r;
    el.dataset.col = c;
    el.setAttribute('role', 'gridcell');

    el.addEventListener('mousedown', (e) => {
      if (_gameState.getState().puzzle?.givens[i] !== 0) e.preventDefault();
    });
    el.addEventListener('click', () => _handleClick(i));
    el.addEventListener('focus', () => _gameState.dispatch({ type: 'SELECT_CELL', index: i }));
    el.addEventListener('keydown', (e) => _handleCellKeydown(e, i));

    _gridEl.appendChild(el);
    _updateCell(el, i, state);
  }

  // Deselect when clicking outside grid (but not when interacting with the
  // numpad — those clicks must preserve cell selection so successive taps apply
  // to the same cell — or with any element marked data-keep-selection).
  //
  // Use composedPath() rather than e.target: the synchronous render triggered
  // by _handleClick replaces pencil-mark span elements mid-propagation, so
  // e.target may be detached by the time this handler fires. composedPath() is
  // captured at dispatch time and is unaffected by DOM mutations.
  document.addEventListener('click', (e) => {
    const path = e.composedPath();
    if (
      path.includes(_gridEl) ||
      path.some(n => n?.id === 'dialog-root') ||
      path.some(n => n?.id === 'numpad-root') ||
      path.some(n => n?.dataset?.keepSelection !== undefined)
    ) return;
    _gameState.dispatch({ type: 'DESELECT' });
  });
}

function _updateCell(el, i, state) {
  const { puzzle, pen, pencil, selected, conflicts, incorrect, won, coachSession } = state;

  const isGiven = puzzle && puzzle.givens[i] !== 0;
  const penVal = pen[i];
  const isSelected = selected === i;
  const isConflict = conflicts.has(i);
  const isIncorrect = incorrect.has(i);

  // Class management.
  el.className = 'cell';
  el.setAttribute('aria-selected', isSelected ? 'true' : 'false');
  // Roving tabindex: the grid is one Tab stop, held by the selected cell, or by
  // r1c1 when nothing is selected.
  el.setAttribute('tabindex', i === (selected ?? 0) ? '0' : '-1');
  if (isGiven) {
    el.classList.add('given');
    el.setAttribute('aria-readonly', 'true');
  } else {
    el.removeAttribute('aria-readonly');
  }

  if (!isGiven && penVal !== 0) el.classList.add('pen');
  if (isSelected) el.classList.add('selected');
  if (isConflict) el.classList.add('conflict');
  if (isIncorrect && !isConflict) el.classList.add('incorrect');
  if (won && !isGiven) el.style.pointerEvents = 'none';
  if (!won) el.style.pointerEvents = '';

  // Coached cell classes and aria-describedby.
  if (coachSession && coachSession.recap === null) {
    const roles = coachSession.step.roles;
    if (roles.target === i)              el.classList.add('coached-target');
    if (roles.cause.includes(i))         el.classList.add('coached-cause');
    if (roles.elimTarget.includes(i))    el.classList.add('coached-elim-target');
    if (roles.unitMember.includes(i))    el.classList.add('coached-unit-member');
    if (roles.scA.includes(i))           el.classList.add('coached-sc-a');
    if (roles.scB.includes(i))           el.classList.add('coached-sc-b');
    if (roles.fin.includes(i))           el.classList.add('coached-fin');
  }

  const isCoached = coachSession?.coachedCells.has(i) === true;
  if (isCoached) {
    el.setAttribute('aria-describedby', 'sr-coached-desc');
  } else {
    el.removeAttribute('aria-describedby');
  }

  el.setAttribute('aria-label', _cellLabel(i, state));

  // Content.
  if (penVal !== 0) {
    el.textContent = penVal;
  } else if (pencil[i] !== 0) {
    _renderPencilMarks(el, i, state);
  } else {
    el.textContent = '';
  }

  if (_decorator !== null) _decorator(el, i, state);
}

function _renderPencilMarks(el, cellIndex, state) {
  const bitset = state.pencil[cellIndex];
  const marks = new Set(iterate(bitset));
  const revealedBits = state.coachSession?.coachRevealedBits[cellIndex] ?? 0;

  const frag = document.createElement('div');
  frag.className = 'pencil-marks';
  for (let d = 1; d <= 9; d++) {
    const span = document.createElement('span');
    const isSet = marks.has(d);
    const isRevealed = isSet && (revealedBits & (1 << (d - 1))) !== 0;
    if (!isSet) {
      span.className = 'pencil-mark empty';
    } else if (isRevealed) {
      span.className = 'pencil-mark coach-reveal';
    } else {
      span.className = 'pencil-mark';
    }
    span.textContent = d;
    frag.appendChild(span);
  }
  el.innerHTML = '';
  el.appendChild(frag);
}

function _cellLabel(i, state) {
  const r = rowOf(i) + 1;
  const c = colOf(i) + 1;
  const { puzzle, pen, pencil, selected, conflicts, incorrect, coachSession } = state;
  const isGiven = puzzle && puzzle.givens[i] !== 0;
  const penVal = pen[i];

  let label = `Row ${r}, column ${c}`;
  if (isGiven) {
    label += `: ${penVal} (given)`;
  } else if (penVal !== 0) {
    label += `: ${penVal}`;
    if (conflicts.has(i)) label += ' — conflict';
    else if (incorrect.has(i)) label += ' — incorrect';
  } else if (pencil[i] !== 0) {
    const revealed = coachSession?.coachRevealedBits[i] ?? 0;
    const userBits = pencil[i] & ~revealed;
    const coachBits = pencil[i] & revealed;
    const userMarks = iterate(userBits);
    const coachMarks = iterate(coachBits);
    if (coachMarks.length > 0 && userMarks.length > 0) {
      label += `: Coach candidates: ${coachMarks.join(', ')}. Your marks: ${userMarks.join(', ')}.`;
    } else if (coachMarks.length > 0) {
      label += `: Coach candidates: ${coachMarks.join(', ')}.`;
    } else {
      label += `: pencil marks ${userMarks.join(', ')}`;
    }
  } else {
    label += ': empty';
  }
  if (selected === i) label += ' (selected)';
  return label;
}

function _handleClick(i) {
  const state = _gameState.getState();
  if (state.puzzle && state.puzzle.givens[i] !== 0) return;
  if (state.won) return;
  _gameState.dispatch({ type: 'SELECT_CELL', index: i });

  // Move DOM focus to the cell element.
  const el = _gridEl.querySelector(`.cell[data-index="${i}"]`);
  el?.focus();
}

function _handleCellKeydown(e, i) {
  // Arrow navigation is handled globally in keyboard.js, but we also handle
  // it here so focus visually follows selection within the grid.
  const arrowDir = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  }[e.key];

  if (arrowDir && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    e.stopPropagation();
    _gameState.dispatch({ type: 'ARROW_NAV', direction: arrowDir });
    // Sync DOM focus with new selection.
    requestAnimationFrame(() => {
      const sel = _gameState.getState().selected;
      if (sel !== null) {
        const next = _gridEl.querySelector(`.cell[data-index="${sel}"]`);
        next?.focus();
      }
    });
  }
}

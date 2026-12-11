/**
 * @fileoverview Unit tests for js/ui/grid.js (UG1–UG21).
 */

import { mount, setCellDecorator, refresh } from '../../ui/grid.js';

const { makeFakeGameState } = window;

function makeGivens(...indices) {
  const g = new Uint8Array(81);
  for (const i of indices) g[i] = 5;
  return g;
}

function makePuzzle({ givens } = {}) {
  return {
    id: 'test',
    difficulty: 'easy',
    givens: givens ?? new Uint8Array(81),
    solution: new Uint8Array(81).fill(1),
    solveTrace: [],
  };
}

/** Creates a full grid-root structure matching index.html. */
function makeGridRoot() {
  const root = document.createElement('div');
  root.id = 'grid-root';
  const grid = document.createElement('div');
  grid.className = 'sudoku-grid';
  grid.setAttribute('role', 'grid');
  root.appendChild(grid);
  document.body.appendChild(root);
  return root;
}

describe('ui/grid.js', () => {
  let root;
  let fakeGs;

  afterEach(() => {
    root?.remove();
    root = null;
  });

  // UG1: mount creates 81 gridcells
  it('UG1: mount creates 81 elements with role=gridcell', () => {
    root = makeGridRoot();
    fakeGs = makeFakeGameState({ puzzle: makePuzzle() });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('[role="gridcell"]');
    expect(cells.length).to.equal(81);
  });

  // UG2: Given cells marked aria-readonly
  it('UG2: given cells have aria-readonly=true', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle({ givens: makeGivens(0, 5, 10) });
    fakeGs = makeFakeGameState({ puzzle });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    expect(cells[0].getAttribute('aria-readonly')).to.equal('true');
    expect(cells[5].getAttribute('aria-readonly')).to.equal('true');
    expect(cells[1].getAttribute('aria-readonly')).to.be.null;
  });

  // UG3: Selection is exposed through aria-selected
  it('UG3: selected cell has aria-selected=true', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle();
    fakeGs = makeFakeGameState({ puzzle, selected: 3 });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    expect(cells[3].getAttribute('aria-selected')).to.equal('true');
    expect(cells[4].getAttribute('aria-selected')).to.equal('false');
  });

  // UG21: Roving tabindex — the grid is one Tab stop
  describe('UG21: roving tabindex', () => {
    const stops = () => [...root.querySelectorAll('.cell')]
      .map((el, i) => [i, el.getAttribute('tabindex')])
      .filter(([, t]) => t === '0')
      .map(([i]) => i);

    it('the selected cell is the only Tab stop; the rest are -1', () => {
      root = makeGridRoot();
      fakeGs = makeFakeGameState({ puzzle: makePuzzle(), selected: 40 });
      mount(root, fakeGs);
      expect(stops()).to.deep.equal([40]);
      expect(root.querySelectorAll('.cell[tabindex="-1"]').length).to.equal(80);
    });

    it('r1c1 holds the Tab stop when nothing is selected', () => {
      root = makeGridRoot();
      fakeGs = makeFakeGameState({ puzzle: makePuzzle(), selected: null });
      mount(root, fakeGs);
      expect(stops()).to.deep.equal([0]);
    });

    it('the Tab stop follows the selection on re-render', () => {
      root = makeGridRoot();
      fakeGs = makeFakeGameState({ puzzle: makePuzzle(), selected: 5 });
      mount(root, fakeGs);
      fakeGs.getState().selected = 77;
      fakeGs._emit('changed', { action: { type: 'SELECT_CELL' }, changed: new Set(['selected']) });
      expect(stops()).to.deep.equal([77]);
    });
  });

  // UG4: Click dispatches SELECT_CELL
  it('UG4: clicking a non-given cell dispatches SELECT_CELL with the cell index', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle(); // no givens
    fakeGs = makeFakeGameState({ puzzle });
    mount(root, fakeGs);
    const cell = root.querySelector('.cell[data-index="7"]');
    cell.click();
    const dispatched = fakeGs.dispatch.calls;
    const selectCall = dispatched.find(a => a.type === 'SELECT_CELL' && a.index === 7);
    expect(selectCall).to.exist;
  });

  // UG5: Arrow keydown dispatches ARROW_NAV
  it('UG5: ArrowRight keydown on a cell dispatches ARROW_NAV with direction=right', () => {
    root = makeGridRoot();
    fakeGs = makeFakeGameState({ puzzle: makePuzzle(), selected: 5 });
    mount(root, fakeGs);
    const cell = root.querySelector('.cell[data-index="5"]');
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const navCall = fakeGs.dispatch.calls.find(a => a.type === 'ARROW_NAV');
    expect(navCall).to.exist;
    expect(navCall.direction).to.equal('right');
  });

  for (const mod of ['ctrlKey', 'metaKey', 'altKey']) {
    it(`UG20: an arrow with ${mod} on a cell is left to the browser`, () => {
      root = makeGridRoot();
      fakeGs = makeFakeGameState({ puzzle: makePuzzle(), selected: 5 });
      mount(root, fakeGs);
      const cell = root.querySelector('.cell[data-index="5"]');
      const e = new KeyboardEvent('keydown', { key: 'ArrowLeft', [mod]: true, bubbles: true, cancelable: true });
      cell.dispatchEvent(e);
      expect(fakeGs.dispatch.calls).to.be.empty;
      expect(e.defaultPrevented).to.be.false;
    });
  }

  // UG6: Conflict class applied to conflict cells
  it('UG6: cells in the conflicts set have class "conflict"', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle();
    fakeGs = makeFakeGameState({ puzzle, conflicts: new Set([2, 11]) });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    expect(cells[2].classList.contains('conflict')).to.be.true;
    expect(cells[11].classList.contains('conflict')).to.be.true;
    expect(cells[0].classList.contains('conflict')).to.be.false;
  });

  // UG7: Incorrect class applied to incorrect cells
  it('UG7: cells in the incorrect set have class "incorrect"', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle();
    fakeGs = makeFakeGameState({ puzzle, incorrect: new Set([4]) });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    expect(cells[4].classList.contains('incorrect')).to.be.true;
    expect(cells[0].classList.contains('incorrect')).to.be.false;
  });

  // UG8: Pen digit rendered
  it('UG8: cell with pen digit shows that digit as text content', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle();
    const pen = new Uint8Array(81);
    pen[6] = 5;
    fakeGs = makeFakeGameState({ puzzle, pen });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    expect(cells[6].textContent).to.equal('5');
  });

  // UG9: Pencil marks rendered
  it('UG9: cell with pencil bits renders a pencil-marks container', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle();
    const pencil = new Uint16Array(81);
    pencil[9] = 0b000000111; // digits 1,2,3
    fakeGs = makeFakeGameState({ puzzle, pencil });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    const marksEl = cells[9].querySelector('.pencil-marks');
    expect(marksEl).to.exist;
  });

  // UG10: aria-label includes "conflict" term for conflict cell
  it('UG10: aria-label for a conflict cell contains the word "conflict"', () => {
    root = makeGridRoot();
    const puzzle = makePuzzle();
    const pen = new Uint8Array(81);
    pen[0] = 3;
    fakeGs = makeFakeGameState({ puzzle, pen, conflicts: new Set([0]) });
    mount(root, fakeGs);
    const cells = root.querySelectorAll('.cell');
    const label = cells[0].getAttribute('aria-label');
    expect(label.toLowerCase()).to.include('conflict');
  });

  // UG11: Re-render skipped when changed keys are irrelevant
  it('UG11: changing a non-grid key does not mutate the DOM', () => {
    root = makeGridRoot();
    fakeGs = makeFakeGameState({ puzzle: makePuzzle() });
    mount(root, fakeGs);

    const cellsBefore = root.querySelectorAll('.cell');
    const firstCellHtml = cellsBefore[0].outerHTML;

    // Emit a 'changed' event with a key that grid.js does not care about.
    fakeGs._emit('changed', { action: { type: 'SET_GENERATING' }, changed: new Set(['generating']) });

    const cellsAfter = root.querySelectorAll('.cell');
    expect(cellsAfter[0].outerHTML).to.equal(firstCellHtml);
  });

  // UG12: Outside-grid click dispatches DESELECT
  it('UG12: clicking outside the grid dispatches DESELECT', () => {
    root = makeGridRoot();
    fakeGs = makeFakeGameState({ puzzle: makePuzzle() });
    mount(root, fakeGs);

    // Click on document body (outside the grid).
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const deselectCall = fakeGs.dispatch.calls.find(a => a.type === 'DESELECT');
    expect(deselectCall).to.exist;
  });

  // UG13: Clicking inside #numpad-root does NOT dispatch DESELECT
  it('UG13: clicking inside #numpad-root does not dispatch DESELECT', () => {
    root = makeGridRoot();
    fakeGs = makeFakeGameState({ puzzle: makePuzzle() });
    mount(root, fakeGs);

    const numpadRoot = document.createElement('div');
    numpadRoot.id = 'numpad-root';
    const btn = document.createElement('button');
    numpadRoot.appendChild(btn);
    document.body.appendChild(numpadRoot);

    btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    numpadRoot.remove();

    const deselectCall = fakeGs.dispatch.calls.find(a => a.type === 'DESELECT');
    expect(deselectCall).to.not.exist;
  });

  it('UG13b: clicking inside an element marked data-keep-selection does not dispatch DESELECT', () => {
    root = makeGridRoot();
    fakeGs = makeFakeGameState({ puzzle: makePuzzle() });
    mount(root, fakeGs);

    const keeper = document.createElement('div');
    keeper.dataset.keepSelection = '';
    const btn = document.createElement('button');
    keeper.appendChild(btn);
    document.body.appendChild(keeper);

    btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    keeper.remove();

    expect(fakeGs.dispatch.calls.find(a => a.type === 'DESELECT')).to.not.exist;
  });

  // ── Cell decorator seam (V4 — developer mode) ───────────────────────────

  describe('cell decorator', () => {
    afterEach(() => setCellDecorator(null));

    function mountGrid(overrides = {}) {
      root = makeGridRoot();
      fakeGs = makeFakeGameState({ puzzle: makePuzzle(), ...overrides });
      mount(root, fakeGs);
    }

    it('UG14: with no decorator, cells render exactly as before', () => {
      mountGrid();
      expect(root.querySelector('.cell').className).to.equal('cell');
    });

    it('UG15: setCellDecorator re-renders at once, calling the hook for all 81 cells in order', () => {
      mountGrid();
      const seen = [];
      setCellDecorator((el, i, state) => { seen.push([el.dataset.index, i, state === fakeGs.getState()]); });
      expect(seen).to.have.length(81);
      seen.forEach(([dataIndex, i, sameState], n) => {
        expect(i).to.equal(n);
        expect(dataIndex).to.equal(String(n));
        expect(sameState).to.be.true;
      });
    });

    it('UG16: the hook runs after the cell is rebuilt, so its additions are visible', () => {
      mountGrid();
      setCellDecorator((el, i) => {
        if (i === 3) {
          el.classList.add('decorated');
          el.setAttribute('aria-label', `${el.getAttribute('aria-label')} [x]`);
          el.textContent = 'D';
        }
      });
      const cell = root.querySelector('.cell[data-index="3"]');
      expect(cell.classList.contains('decorated')).to.be.true;
      expect(cell.getAttribute('aria-label')).to.equal('Row 1, column 4: empty [x]');
      expect(cell.textContent).to.equal('D');
    });

    it('UG17: the hook runs again on every state-driven render', () => {
      mountGrid();
      let calls = 0;
      setCellDecorator(() => { calls++; });
      fakeGs._emit('changed', { action: { type: 'X' }, changed: new Set(['selected']) });
      expect(calls).to.equal(162);
    });

    it('UG18: clearing the decorator re-renders and discards what it added', () => {
      mountGrid();
      setCellDecorator(el => el.classList.add('decorated'));
      setCellDecorator(null);
      expect(root.querySelectorAll('.decorated')).to.have.length(0);
    });

    it('UG19: refresh re-renders from current state without a change event', () => {
      mountGrid({ pen: new Uint8Array(81) });
      let calls = 0;
      setCellDecorator(() => { calls++; });
      fakeGs.getState().pen[10] = 7;
      refresh();
      expect(calls).to.equal(162);
      expect(root.querySelector('.cell[data-index="10"]').textContent).to.equal('7');
    });
  });
});

/**
 * @fileoverview Integration tests for the header menu and control
 * consolidation (HMI1–HMI37, tspec-hamburger-menu §3.1): the real app in a
 * sized iframe. Every test waits for `state.puzzle !== null` before acting,
 * except HMI12 and HMI29, which act before the first puzzle on purpose.
 *
 * Keys are synthetic `KeyboardEvent`s dispatched on the frame's active
 * element. They run the app's listeners but never a browser default: a
 * synthetic Tab moves no focus and a synthetic Enter on a button clicks
 * nothing. Where a step relies on such a default (Tab to a dialog button,
 * Enter on it), the test performs it directly (`focus()`, `click()`).
 */

import {
  createApp, waitFor, waitForPuzzle, appFrame, gsOf, seedSavedGame, readStats, enter,
  openMenu, clickMenuItem, DIFF_KEY,
} from './_app.js';
import { contrast } from './sharing.test.js';
import { KIDDIE, KIDDIE_SOLUTION } from '../fixtures/puzzles/loadable.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const WIDE = { width: 1100, height: 900 };
const THEMES = ['minimalist', 'coffee', 'school', 'terminal', 'mountain'];
const FIRST_EMPTY = KIDDIE.indexOf('0');

/** Wraps a booted frame with the helpers every test uses. */
function rig(iframe) {
  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  const $ = id => doc.getElementById(id);
  return {
    iframe, doc, win, $,
    gs: gsOf(iframe),
    css: el => win.getComputedStyle(el),
    active: () => doc.activeElement,
    key(k, mods = {}) {
      const e = new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...mods });
      doc.activeElement.dispatchEvent(e);
      return e;
    },
    /** A mouse click: unlike `el.click()`, it counts one pointer click (`detail` 1). */
    pointerClick(el) {
      el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    },
    /** A keyboard press of a button: Enter and Space fire a click with `detail` 0, as `el.click()` does. */
    keyPress(el) {
      el.click();
    },
    menuOpen: () => $('menu-button').getAttribute('aria-expanded') === 'true',
    /** Focuses the menu button and opens the menu with Enter (keyboard path). */
    openByKey() {
      $('menu-button').focus();
      this.key('Enter');
    },
    cell: i => doc.querySelector(`.cell[data-index="${i}"]`),
    grid: () => doc.querySelector('.sudoku-grid'),
    srText: () => $('sr-live').textContent,
  };
}

/** Displayed, enabled, Tab-reachable elements in document order. */
function tabStops(doc) {
  const sel = 'a[href], button, select, input, textarea, [tabindex]';
  return [...doc.querySelectorAll(sel)].filter(el =>
    el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0 &&
    el.getAttribute('tabindex') !== '-1');
}

/** A comparable snapshot of the game state the menu must never touch. */
function snapshot(gs) {
  const s = gs.getState();
  return JSON.stringify({
    pen: [...s.pen], pencil: [...s.pencil], activeMode: s.activeMode, selected: s.selected,
    coachSession: s.coachSession ?? null, undo: s.undoSnapshot ?? null, hints: s.hintsRemaining,
  });
}

/** Every `rgb()/rgba()` stop of body's computed background, or its colour. */
function backdropStops(r) {
  const style = r.css(r.doc.body);
  const stops = style.backgroundImage.match(/rgba?\([^)]*\)/g) ?? [];
  return stops.length > 0 ? stops : [style.backgroundColor];
}

const worstContrast = (color, stops) => Math.min(...stops.map(s => contrast(color, s)));

/** Composites `rgba()` `top` over opaque `under`; returns an `rgb()` string. */
function flatten(top, under) {
  const t = top.match(/[\d.]+/g).map(Number);
  const u = under.match(/[\d.]+/g).map(Number);
  const a = t.length > 3 ? t[3] : 1;
  const mix = i => Math.round(t[i] * a + u[i] * (1 - a));
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

describe('integration: header menu (HMI)', function () {
  this.timeout(60000);

  let iframe;

  afterEach(() => {
    iframe?.remove();
    iframe = null;
  });

  async function boot(size = WIDE, src = '/index.html') {
    iframe = createApp(src, size);
    await waitForPuzzle(iframe);
    return rig(iframe);
  }

  const seedKiddie = (opts = {}) =>
    seedSavedGame({ givens: KIDDIE, solution: KIDDIE_SOLUTION, difficulty: 'easy', ...opts });

  /** Seeds a game whose only empty cell is FIRST_EMPTY. */
  function seedOneFromSolved() {
    const entries = {};
    for (let i = 0; i < 81; i++) {
      if (KIDDIE[i] === '0' && i !== FIRST_EMPTY) entries[i] = Number(KIDDIE_SOLUTION[i]);
    }
    seedKiddie({ entries });
  }

  /**
   * Nightmare often generates in under the busy card's 3 s delay here, and the
   * pre-generation cache serves the next one at once, so the tspec's
   * retry-on-real-generation precondition was never met. Instead the frame's
   * worker drops every generation request from now on: a request that misses
   * the cache stays pending until cancelled, and no new cache entry is primed.
   */
  function stallGeneration(r) {
    const proto = r.win.Worker.prototype;
    const post = proto.postMessage;
    proto.postMessage = function (msg, ...rest) {
      if (msg?.type === 'GEN_REQUEST') return undefined;
      return post.call(this, msg, ...rest);
    };
  }

  /** Starts a request with `start()` until the busy card's Cancel shows (≤ 3 requests). */
  async function untilCancelShows(r, start) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = r.gs.getState().puzzle.id;
      start();
      const cancel = r.doc.querySelector('.busy-cancel');
      await waitFor(() => !cancel.hidden || r.gs.getState().puzzle.id !== id ||
        r.doc.querySelector('#modal-backdrop.open'), 25000, 'busy Cancel');
      if (!cancel.hidden) return cancel;
      if (r.doc.querySelector('#modal-backdrop.open')) r.$('modal-cancel').click();
    }
    throw new Error('busy Cancel never appeared in 3 requests');
  }

  // ── Layout and the narrow rule ────────────────────────────────────────────

  it('HMI1: the menu button is the first tab stop and the menu overlays the board', async () => {
    for (const size of [WIDE, { width: 400, height: 800 }]) {
      iframe?.remove();
      const r = await boot(size);
      const what = `${size.width}px`;
      expect(tabStops(r.doc)[0], what).to.equal(r.$('menu-button'));

      openMenu(iframe);
      await sleep(200);   // the open animation translates the panel
      for (const item of r.doc.querySelectorAll('#app-menu .mi')) {
        const rect = item.getBoundingClientRect();
        if (rect.width === 0) continue;   // Left-handed at ≤780px
        const hit = r.doc.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        expect(hit?.closest('.mi'), `${what} ${item.id}`).to.equal(item);
      }
      const m = r.$('app-menu').getBoundingClientRect();
      expect(m.left, what).to.be.at.least(0);
      expect(m.top, what).to.be.at.least(0);
      expect(m.right, what).to.be.at.most(r.win.innerWidth);
      expect(m.bottom, what).to.be.at.most(r.win.innerHeight);
    }
  });

  it('HMI2: the menu fits the viewport at narrow widths', async () => {
    for (const size of [{ width: 320, height: 640 }, { width: 390, height: 800 }, { width: 780, height: 800 }]) {
      iframe?.remove();
      const r = await boot(size);
      const what = `${size.width}px`;
      openMenu(iframe);
      await sleep(200);
      const m = r.$('app-menu').getBoundingClientRect();
      expect(m.left, what).to.be.at.least(0);
      expect(m.right, what).to.be.at.most(r.win.innerWidth);
      for (const item of r.doc.querySelectorAll('#app-menu .mi')) {
        const h = item.getBoundingClientRect().height;
        if (h === 0) continue;
        expect(h, `${what} ${item.id}`).to.be.at.least(44);
      }
    }
  });

  it('HMI3: Left-handed is hidden exactly at ≤780px, in CSS and in the keyboard model', async () => {
    for (const [width, display, previous] of [[780, false, 'mi-theme-mountain'], [781, true, 'mi-hand']]) {
      iframe?.remove();
      const r = await boot({ width, height: 800 });
      r.$('menu-button').focus();
      r.key('ArrowUp');
      expect(r.css(r.$('mi-hand')).display !== 'none', `${width}px display`).to.equal(display);
      expect(r.active().id, `${width}px last`).to.equal('mi-letters');
      r.key('ArrowUp');
      expect(r.active().id, `${width}px before last`).to.equal(previous);
    }
  });

  it('HMI4: crossing the breakpoint while Left-handed has focus moves focus to Quick keys', async () => {
    const r = await boot(WIDE);
    await appFrame(iframe);
    const sr = r.srText();
    r.openByKey();
    r.key('End');
    r.key('ArrowUp');
    expect(r.active()).to.equal(r.$('mi-hand'));

    iframe.style.width = '400px';
    iframe.style.height = '800px';
    await waitFor(() => r.active() === r.$('mi-letters'), 5000, 'focus on Quick keys');

    expect(r.menuOpen()).to.be.true;
    await appFrame(iframe);
    expect(r.srText()).to.equal(sr);
  });

  // ── Keyboard isolation and outside clicks ─────────────────────────────────

  it('HMI5: game shortcuts are suppressed while a menu item has focus, with the real listeners', async () => {
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    const empties = [...Array(81).keys()].filter(i => givens[i] === 0);
    enter(iframe, empties[0], 1);   // something for Ctrl+Z to undo
    r.gs.dispatch({ type: 'SELECT_CELL', index: empties[1] });
    r.cell(empties[1]).focus();

    r.openByKey();
    expect(r.menuOpen()).to.be.true;
    expect(r.gs.getState().selected, 'keyboard open keeps the selection').to.equal(empties[1]);

    const before = snapshot(r.gs);
    for (const [k, mods] of [['5'], ['p'], ['c'], ['Backspace'], ['ArrowRight'], ['Home'], ['z', { ctrlKey: true }], ['m']]) {
      r.key(k, mods);
      if (k === 'c') expect(r.active()).to.equal(r.$('mi-theme-coffee'));
      if (k === 'm') expect(r.active()).to.equal(r.$('mi-theme-minimalist'));
    }
    await appFrame(iframe);
    expect(snapshot(r.gs)).to.equal(before);
    expect(r.menuOpen()).to.be.true;
  });

  it('HMI6: a pointer click on the menu button deselects; outside clicks route focus', async () => {
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    const empty = givens.findIndex(g => g === 0);
    r.gs.dispatch({ type: 'SELECT_CELL', index: empty });

    r.$('menu-button').click();
    expect(r.gs.getState().selected).to.be.null;

    // (a) a cell: focus lands on it (focusin closes), the click selects it.
    r.cell(empty).focus();
    r.cell(empty).click();
    expect(r.menuOpen(), '(a) closed').to.be.false;
    expect(r.active(), '(a) focus').to.equal(r.cell(empty));
    expect(r.gs.getState().selected, '(a) selected').to.equal(empty);

    // (b) a number pad digit takes no focus.
    r.$('menu-button').click();
    r.doc.querySelector('.btn-digit').click();
    expect(r.menuOpen(), '(b) closed').to.be.false;
    expect(r.active(), '(b) focus').to.equal(r.$('menu-button'));

    // (c) empty page area.
    r.$('menu-button').click();
    r.doc.querySelector('main').click();
    expect(r.menuOpen(), '(c) closed').to.be.false;
    expect(r.active(), '(c) focus').to.equal(r.$('menu-button'));
  });

  // ── Reset, Statistics, New Puzzle ─────────────────────────────────────────

  it('HMI7: Reset through the menu by keyboard, confirmed', async () => {
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    const empty = givens.findIndex(g => g === 0);
    enter(iframe, empty, 1);

    r.openByKey();
    r.key('ArrowDown');
    r.key('ArrowDown');
    expect(r.active()).to.equal(r.$('mi-reset'));
    r.key('Enter');
    expect(r.doc.querySelector('#modal-backdrop.open'), 'dialog open').to.exist;
    expect(r.active()).to.equal(r.$('modal-cancel'));

    // Tab to Reset, Enter (browser defaults; see the file comment).
    r.$('modal-confirm').focus();
    r.$('modal-confirm').click();
    await appFrame(iframe);

    const s = r.gs.getState();
    expect(s.pen[empty]).to.equal(0);
    expect(s.selected).to.be.null;
    expect(r.srText()).to.equal('Puzzle reset.');
    expect(r.active()).to.equal(r.grid());
    expect(r.grid().matches(':focus-visible')).to.be.true;
    const ring = r.css(r.grid());
    expect([ring.outlineWidth, ring.outlineStyle, ring.outlineOffset]).to.deep.equal(['2px', 'solid', '3px']);

    r.key('ArrowRight');
    await appFrame(iframe);
    expect(r.active()).to.equal(r.cell(0));
    expect(r.gs.getState().selected).to.equal(0);
  });

  it('HMI8: Statistics end to end', async () => {
    seedKiddie({ difficulty: 'medium' });
    const r = await boot(WIDE);
    expect(r.gs.getState().puzzle.difficulty).to.equal('medium');
    r.gs.dispatch({ type: 'SELECT_CELL', index: FIRST_EMPTY });

    r.openByKey();
    r.key('Enter');   // Statistics is the first item

    const dlg = r.$('stats-backdrop');
    expect(dlg.classList.contains('open')).to.be.true;
    expect(dlg.getAttribute('role')).to.equal('dialog');
    expect(r.$(dlg.getAttribute('aria-labelledby')).textContent).to.equal('Statistics');
    expect(r.active()).to.equal(r.$('stats-close'));
    const stats = readStats(iframe);
    expect(Object.keys(stats)).to.have.length(7);
    const medium = [...r.doc.querySelectorAll('#stats-tbody tr')]
      .find(tr => tr.cells[0].textContent.trim() === 'Medium');
    expect(medium.getAttribute('aria-label')).to.include('current level');

    r.key('5');
    expect(r.gs.getState().pen[FIRST_EMPTY], 'digit key inside the dialog').to.equal(0);

    r.key('Escape');
    expect(dlg.classList.contains('open')).to.be.false;
    expect(r.active()).to.equal(r.$('menu-button'));
    expect(r.menuOpen()).to.be.false;
  });

  it('HMI9: New Puzzle clicked with no progress: focus stays while generating, then the grid', async () => {
    const r = await boot(WIDE);
    const id = r.gs.getState().puzzle.id;
    r.$('btn-new').focus();
    r.pointerClick(r.$('btn-new'));
    const during = r.active();

    await waitFor(() => r.gs.getState().puzzle.id !== id && !r.gs.getState().generating, 20000, 'new puzzle');
    expect(during).to.equal(r.$('btn-new'));
    expect(r.active()).to.equal(r.grid());
    expect(r.gs.getState().selected).to.be.null;
  });

  it('HMI9K: New Puzzle pressed by keyboard with no progress: focus stays on New Puzzle after load', async () => {
    const r = await boot(WIDE);
    const id = r.gs.getState().puzzle.id;
    r.$('btn-new').focus();
    r.keyPress(r.$('btn-new'));

    await waitFor(() => r.gs.getState().puzzle.id !== id && !r.gs.getState().generating, 20000, 'new puzzle');
    expect(r.active()).to.equal(r.$('btn-new'));
    expect(r.gs.getState().selected).to.be.null;
  });

  it('HMI10: New Puzzle over progress: confirm keeps New Puzzle then the grid; cancel returns to New Puzzle', async () => {
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    const empty = givens.findIndex(g => g === 0);

    // Cancel first: nothing is requested.
    enter(iframe, empty, 1);
    r.gs.dispatch({ type: 'DESELECT' });
    const id = r.gs.getState().puzzle.id;
    r.$('btn-new').focus();
    r.pointerClick(r.$('btn-new'));
    expect(r.active()).to.equal(r.$('modal-cancel'));
    r.$('modal-cancel').click();
    expect(r.active(), 'after cancel').to.equal(r.$('btn-new'));
    await sleep(500);
    expect(r.gs.getState().puzzle.id).to.equal(id);
    expect(r.gs.getState().generating).to.not.be.ok;

    // Confirm.
    r.pointerClick(r.$('btn-new'));
    r.$('modal-confirm').click();
    expect(r.active(), 'while generating').to.equal(r.$('btn-new'));
    await waitFor(() => r.gs.getState().puzzle.id !== id && !r.gs.getState().generating, 20000, 'new puzzle');
    expect(r.active(), 'after load').to.equal(r.grid());
  });

  it('HMI10K: New Puzzle pressed by keyboard over progress: focus is on New Puzzle after confirm and after load', async () => {
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    enter(iframe, givens.findIndex(g => g === 0), 1);
    r.gs.dispatch({ type: 'DESELECT' });
    const id = r.gs.getState().puzzle.id;

    r.$('btn-new').focus();
    r.keyPress(r.$('btn-new'));
    r.$('modal-confirm').click();
    expect(r.active(), 'while generating').to.equal(r.$('btn-new'));
    await waitFor(() => r.gs.getState().puzzle.id !== id && !r.gs.getState().generating, 20000, 'new puzzle');
    expect(r.active(), 'after load').to.equal(r.$('btn-new'));
  });

  it('HMI11: the load guard keeps an open menu open', async () => {
    const r = await boot(WIDE);
    const id = r.gs.getState().puzzle.id;
    r.$('btn-new').click();
    r.openByKey();

    await waitFor(() => r.gs.getState().puzzle.id !== id && !r.gs.getState().generating, 20000, 'new puzzle');
    await appFrame(iframe);
    expect(r.menuOpen()).to.be.true;
    expect(r.active().closest('#app-menu .mi')).to.exist;
    expect(r.$('mi-share').hasAttribute('aria-disabled')).to.be.false;
  });

  it('HMI12: Share and Reset are disabled before the first puzzle and enable live', async () => {
    let r = null;
    for (let attempt = 0; attempt < 3 && r === null; attempt++) {
      iframe?.remove();
      localStorage.clear();
      localStorage.setItem(DIFF_KEY, JSON.stringify('hard'));
      iframe = createApp('/index.html', WIDE);
      await waitFor(() => iframe.contentDocument?.getElementById('mi-share'), 20000, 'menu mounted');
      const candidate = rig(iframe);
      candidate.openByKey();
      if (candidate.gs.getState().puzzle === null) r = candidate;
    }
    expect(r, 'menu opened before the first puzzle in 3 boots').to.not.be.null;

    for (const id of ['mi-share', 'mi-reset']) {
      expect(r.$(id).getAttribute('aria-disabled'), id).to.equal('true');
    }
    r.$('mi-reset').focus();
    r.key('Enter');
    expect(r.doc.querySelector('#modal-backdrop.open'), 'no Reset dialog').to.be.null;
    expect(r.active()).to.equal(r.$('mi-reset'));
    expect(r.menuOpen()).to.be.true;

    await waitForPuzzle(iframe, 30000);
    expect(r.$('mi-share').hasAttribute('aria-disabled')).to.be.false;
    expect(r.$('mi-reset').hasAttribute('aria-disabled')).to.be.false;
    expect(r.menuOpen()).to.be.true;
  });

  it('HMI13: Difficulty path: load returns to the selector; a load closes an open menu (O3)', async () => {
    const r = await boot(WIDE);
    const select = r.$('difficulty-select');
    const change = tier => {
      select.value = tier;
      select.dispatchEvent(new r.win.Event('change', { bubbles: true }));
    };
    const loaded = (id, tier) => waitFor(() => {
      const s = r.gs.getState();
      return s.puzzle.id !== id && s.puzzle.difficulty === tier && !s.generating;
    }, 20000, `${tier} puzzle`);

    // (a)
    let id = r.gs.getState().puzzle.id;
    select.focus();
    change('easy');
    await loaded(id, 'easy');
    expect(r.active(), '(a)').to.equal(select);

    // (b)
    id = r.gs.getState().puzzle.id;
    change('kiddie');
    r.openByKey();
    expect(r.menuOpen(), '(b) open while generating').to.be.true;
    await loaded(id, 'kiddie');
    expect(r.menuOpen(), '(b) closed by the load').to.be.false;
    expect(r.active(), '(b)').to.equal(select);
  });

  it('HMI14: busy Cancel returns focus to its origin', async function () {
    this.timeout(120000);
    // (a) New Puzzle origin: Cancel takes focus itself.
    seedKiddie({ difficulty: 'nightmare' });
    let r = await boot(WIDE);
    stallGeneration(r);
    let cancel = await untilCancelShows(r, () => { r.$('btn-new').focus(); r.$('btn-new').click(); });
    await waitFor(() => r.active() === cancel, 2000, 'Cancel focused');
    cancel.click();
    await appFrame(iframe);
    expect(r.active(), '(a)').to.equal(r.$('btn-new'));
    expect(r.srText()).to.equal('Puzzle search cancelled.');

    // (b) Difficulty origin.
    iframe.remove();
    seedKiddie({ difficulty: 'easy' });
    r = await boot(WIDE);
    stallGeneration(r);
    const select = r.$('difficulty-select');
    cancel = await untilCancelShows(r, () => {
      select.focus();
      select.value = select.value === 'nightmare' ? 'diabolical' : 'nightmare';
      select.dispatchEvent(new r.win.Event('change', { bubbles: true }));
    });
    cancel.focus();
    cancel.click();
    await appFrame(iframe);
    expect(r.active(), '(b)').to.equal(select);
  });

  // ── Dialog precedence ─────────────────────────────────────────────────────

  /** Opens a confirmation through the frame's own dialog module instance. */
  async function openConfirmation(r) {
    const dialog = await r.win.eval("import('/js/ui/dialog.js')");
    dialog.open({ title: 'Test', body: 'Body', confirmLabel: 'OK', onConfirm: () => {} });
  }

  it('HMI15: a programmatic confirmation over the open menu returns focus to the menu button', async () => {
    const r = await boot(WIDE);
    r.openByKey();
    r.key('ArrowDown');
    const order = [];
    r.doc.addEventListener('focusin', e => order.push(e.target.id));

    await openConfirmation(r);

    expect(r.menuOpen()).to.be.false;
    expect(order).to.deep.equal(['menu-button', 'modal-cancel']);
    expect(r.active()).to.equal(r.$('modal-cancel'));
    r.key('Escape');
    expect(r.active()).to.equal(r.$('menu-button'));
  });

  it('HMI16: a confirmation over the Statistics dialog closes Statistics first (O1)', async () => {
    const r = await boot(WIDE);
    clickMenuItem(iframe, 'mi-stats');
    expect(r.$('stats-backdrop').classList.contains('open')).to.be.true;

    await openConfirmation(r);

    expect(r.$('stats-backdrop').classList.contains('open')).to.be.false;
    expect(r.doc.querySelectorAll('.modal-backdrop.open')).to.have.length(1);
    r.$('modal-cancel').click();
    expect(r.active()).to.equal(r.$('menu-button'));
  });

  it('HMI17: the win state with the menu open closes it and focuses New Puzzle', async () => {
    seedOneFromSolved();
    const r = await boot(WIDE);
    r.openByKey();
    expect(r.menuOpen()).to.be.true;

    enter(iframe, FIRST_EMPTY, Number(KIDDIE_SOLUTION[FIRST_EMPTY]));

    expect(r.gs.getState().won).to.be.true;
    expect(r.menuOpen()).to.be.false;
    await waitFor(() => r.active() === r.$('btn-new'), 3000, 'focus on New Puzzle');
  });

  // ── Settings from the menu ────────────────────────────────────────────────

  it('HMI18: theme and Left-handed from the menu keep the menu open and the game intact', async () => {
    const r = await boot(WIDE);
    const left = sel => r.doc.querySelector(sel).getBoundingClientRect().left;
    const before = snapshot(r.gs);

    r.openByKey();
    r.key('c');
    r.key('Enter');
    await appFrame(iframe);
    expect(r.doc.body.classList.contains('theme-coffee')).to.be.true;
    expect(r.srText()).to.equal('Theme changed to Coffee Shop.');

    r.key('l');
    expect(r.active()).to.equal(r.$('mi-hand'));
    r.key('Enter');
    await new Promise(res => r.win.requestAnimationFrame(res));
    expect(r.doc.documentElement.getAttribute('data-hand')).to.equal('left');
    expect(left('#numpad-root')).to.be.below(left('.sudoku-grid'));
    expect(r.menuOpen()).to.be.true;
    expect(r.active()).to.equal(r.$('mi-hand'));
    expect(snapshot(r.gs)).to.equal(before);

    r.key('Tab');
    expect(r.menuOpen()).to.be.false;
    expect(r.active()).to.equal(r.$('difficulty-select'));
  });

  // ── Layout ────────────────────────────────────────────────────────────────

  it('HMI19: wide layout: the pad top is the grid top in both hands and every theme', async () => {
    const r = await boot(WIDE);
    const rect = sel => r.doc.querySelector(sel).getBoundingClientRect();
    for (const theme of THEMES) {
      clickMenuItem(iframe, `mi-theme-${theme}`);
      for (const hand of ['right', 'left']) {
        if ((r.doc.documentElement.getAttribute('data-hand') === 'left') !== (hand === 'left')) {
          clickMenuItem(iframe, 'mi-hand');
        }
        r.key('Escape');
        await sleep(300);   // theme transitions
        const what = `${theme}/${hand}`;
        expect(Math.abs(rect('#numpad-root').top - rect('.sudoku-grid').top), `${what} tops`).to.be.at.most(1);
        if (hand === 'left') {
          expect(rect('.right-col').right, `${what} columns`).to.be.at.most(rect('.grid-wrapper').left);
        } else {
          expect(rect('.grid-wrapper').right, `${what} columns`).to.be.at.most(rect('.right-col').left);
        }
        for (const [a, b] of [['#btn-mode', '#btn-undo'], ['#btn-coach', '#btn-clear'], ['#btn-hint', '#btn-erase-all']]) {
          expect(rect(a).top, `${what} ${a}/${b}`).to.equal(rect(b).top);
        }
      }
    }
  });

  it('HMI20: narrow layout stacks cluster, grid, pad identically in both hands', async () => {
    for (const hand of ['right', 'left']) {
      iframe?.remove();
      document.cookie = `sudoku.hand=${hand}; path=/`;
      const r = await boot({ width: 400, height: 800 });
      const rect = sel => r.doc.querySelector(sel).getBoundingClientRect();
      const grid = rect('.sudoku-grid');
      expect(rect('.next-game').bottom, `${hand} cluster`).to.be.at.most(grid.top);
      expect(grid.bottom, `${hand} pad`).to.be.at.most(rect('#numpad-root').top);
      for (const id of ['btn-new', 'difficulty-select']) {
        expect(r.$(id).getClientRects().length, `${hand} ${id}`).to.be.above(0);
        expect(r.css(r.$(id)).display, `${hand} ${id}`).not.to.equal('none');
      }
    }
  });

  // ── Contrast (R15) ────────────────────────────────────────────────────────

  /** The R15 indicators on the page backdrop, as [name, element, pseudo-class]. */
  const backdropIndicators = r => [
    ['digit', r.doc.querySelector('.btn-digit'), ':focus-visible'],
    ['New Puzzle', r.$('btn-new'), ':focus-visible'],
    ['Difficulty', r.$('difficulty-select'), ':focus'],
    ['grid', r.grid(), ':focus-visible'],
  ];

  it('HMI21: Coffee focus indicators on the page backdrop reach 3:1 (R15)', async () => {
    const r = await boot(WIDE);
    clickMenuItem(iframe, 'mi-theme-coffee');
    r.key('Escape');
    await sleep(300);
    const stops = backdropStops(r);
    for (const [name, el, pseudo] of backdropIndicators(r)) {
      el.focus();
      expect(el.matches(pseudo), `${name} ${pseudo}`).to.be.true;
      const color = r.css(el).outlineColor;
      expect(color, name).to.equal('rgb(201, 169, 122)');
      expect(worstContrast(color, stops), name).to.be.at.least(3);
    }

    clickMenuItem(iframe, 'mi-stats');
    expect(r.active()).to.equal(r.$('stats-close'));
    expect(r.css(r.$('stats-close')).outlineColor).to.equal('rgb(139, 69, 19)');
  });

  it('HMI22: indicators on the page backdrop reach 3:1 in the other four themes', async () => {
    const r = await boot(WIDE);
    for (const theme of THEMES.filter(t => t !== 'coffee')) {
      clickMenuItem(iframe, `mi-theme-${theme}`);
      r.key('Escape');
      await sleep(300);
      const stops = backdropStops(r);
      for (const [name, el] of backdropIndicators(r)) {
        el.focus();
        const ratio = worstContrast(r.css(el).outlineColor, stops);
        expect(ratio, `${theme} ${name}`).to.be.at.least(3);
      }
    }
  });

  it('HMI23: a focused disabled menu item keeps a full-strength ring in every theme', async () => {
    const r = await boot(WIDE);
    for (const theme of THEMES) {
      clickMenuItem(iframe, `mi-theme-${theme}`);
      const share = r.$('mi-share');
      share.setAttribute('aria-disabled', 'true');   // after opening, which resyncs it
      share.focus();
      await sleep(200);   // item background transition
      const style = r.css(share);
      expect(style.opacity, `${theme} item`).to.equal('1');
      for (const child of share.children) {
        const want = child.classList.contains('mi-hint') ? '0.3' : '0.38';
        expect(r.css(child).opacity, `${theme} ${child.className}`).to.equal(want);
      }
      const ring = style.boxShadow.match(/rgba?\([^)]*\)/)[0];
      const bg = flatten(style.backgroundColor, r.css(r.$('app-menu')).backgroundColor);
      expect(contrast(ring, bg), `${theme} ring`).to.be.at.least(3);
      r.key('Escape');
    }
  });

  it('HMI24: the grid ring is keyboard-only by rule', async () => {
    const r = await boot(WIDE);
    const rules = [];
    for (const sheet of r.doc.styleSheets) {
      for (const rule of sheet.cssRules) if (rule.selectorText) rules.push(rule);
    }
    const focus = rules.find(x => x.selectorText === '.sudoku-grid:focus');
    const visible = rules.find(x => x.selectorText === '.sudoku-grid:focus-visible');
    expect(focus, '.sudoku-grid:focus rule').to.exist;
    expect(focus.style.outlineStyle).to.equal('none');
    expect(visible, '.sudoku-grid:focus-visible rule').to.exist;
    // A shorthand holding var() leaves its longhands unset in the CSSOM.
    expect(visible.style.outline).to.equal('2px solid var(--accent)');
    expect(visible.style.outlineOffset).to.equal('3px');
  });

  // ── Global shortcut M (A1) ────────────────────────────────────────────────

  function expectOpened(r, e, what) {
    expect(r.menuOpen(), what).to.be.true;
    expect(r.$('app-menu').hidden, what).to.be.false;
    expect(r.active(), what).to.equal(r.$('mi-stats'));
    expect([...r.doc.querySelectorAll('#app-menu .mi[tabindex="0"]')], what).to.deep.equal([r.$('mi-stats')]);
    expect(e.defaultPrevented, what).to.be.true;
  }

  /** Presses M on the focused element and asserts that nothing happened. */
  function expectIgnored(r, what) {
    const focused = r.active();
    const before = snapshot(r.gs);
    const e = r.key('m');
    expect(r.menuOpen(), what).to.be.false;
    expect(r.active(), what).to.equal(focused);
    expect(snapshot(r.gs), what).to.equal(before);
    expect(e.defaultPrevented, what).to.be.false;
  }

  const blurAll = r => {
    r.active().blur();
    expect(r.active()).to.equal(r.doc.body);
  };

  /** Escape from the open menu lands on the menu button. */
  function escapeToButton(r, what) {
    r.key('Escape');
    expect(r.menuOpen(), what).to.be.false;
    expect(r.active(), what).to.equal(r.$('menu-button'));
  }

  /** Counts dispatches through the app's store until `remove()`. */
  function countDispatches(gs) {
    const orig = gs.dispatch;
    const counter = { count: 0, remove: () => { gs.dispatch = orig; } };
    gs.dispatch = action => { counter.count++; return orig(action); };
    return counter;
  }

  it('HMI25: the menu button declares the shortcut once mounted, not in the source', async () => {
    const html = await (await fetch('/index.html')).text();
    const source = new DOMParser().parseFromString(html, 'text/html');
    expect(source.querySelector('#menu-button').getAttribute('aria-label')).to.equal('Menu');
    expect(source.querySelectorAll('[aria-keyshortcuts]')).to.have.length(0);

    const r = await boot(WIDE);
    const declaring = [...r.doc.querySelectorAll('[aria-keyshortcuts]')];
    expect(declaring.map(el => el.id)).to.deep.equal(['menu-button']);
    expect(declaring[0].getAttribute('aria-keyshortcuts')).to.equal('M');
    expect(declaring[0].getAttribute('aria-label')).to.equal('Menu');
  });

  it('HMI26: M opens the menu from every kind of focus', async () => {
    const r = await boot(WIDE);
    const notice = await r.win.eval("import('/js/ui/notice.js')");
    const dismiss = () => r.doc.querySelector('#notice-root .notice-dismiss');
    const before = snapshot(r.gs);
    const cases = [
      ['body', () => r.doc.body],
      ['New Puzzle', () => r.$('btn-new')],
      ['Pen/Pencil', () => r.$('btn-mode')],
      ['grid', () => r.grid()],
      ['menu button', () => r.$('menu-button')],
      ['notice Dismiss', () => { notice.show('x'); return dismiss(); }],
    ];
    for (const [what, target] of cases) {
      const el = target();
      if (el === r.doc.body) blurAll(r);
      else el.focus();
      expect(r.active(), `${what} focused`).to.equal(el);

      const dispatches = countDispatches(r.gs);
      const e = r.key('m');
      dispatches.remove();

      expectOpened(r, e, what);
      expect(dispatches.count, `${what} dispatches`).to.equal(0);
      expect(snapshot(r.gs), what).to.equal(before);
      escapeToButton(r, what);
    }
    expect(r.$('notice-root').hidden).to.be.false;
    expect(dismiss(), 'notice still shown').to.exist;
  });

  it('HMI27: M keeps the cell selection', async () => {
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    const empties = [...Array(81).keys()].filter(i => givens[i] === 0);
    enter(iframe, empties[0], 1);
    const cell = r.cell(empties[1]);

    for (const [k, mods] of [['m'], ['M', { shiftKey: true }]]) {
      r.gs.dispatch({ type: 'SELECT_CELL', index: empties[1] });
      cell.focus();
      const before = snapshot(r.gs);
      expect(r.gs.getState().selected).to.equal(empties[1]);

      expectOpened(r, r.key(k, mods), k);
      expect(snapshot(r.gs), `${k}: after opening`).to.equal(before);
      expect(cell.classList.contains('selected'), k).to.be.true;

      escapeToButton(r, k);
      expect(snapshot(r.gs), `${k}: after Escape`).to.equal(before);
      expect(cell.classList.contains('selected'), k).to.be.true;
    }
  });

  it('HMI28: M leaves an active coach session alone', async () => {
    seedKiddie();
    const r = await boot(WIDE);
    r.$('btn-coach').click();
    const session = r.gs.getState().coachSession;
    expect(session, 'coach session').to.not.be.null;
    const coached = [...session.coachedCells][0];
    r.cell(coached).focus();
    await appFrame(iframe);
    const expectCoaching = what => {
      expect(r.gs.getState().coachSession === session, `${what}: same session`).to.be.true;
      expect(r.$('coach-panel-wrap').classList.contains('open'), `${what}: panel`).to.be.true;
      expect(r.$('coach-overlay').classList.contains('visible'), `${what}: overlay`).to.be.true;
      expect(r.$('btn-coach').classList.contains('coaching'), `${what}: button`).to.be.true;
    };
    expectCoaching('before');
    const before = snapshot(r.gs);

    expectOpened(r, r.key('m'));
    await appFrame(iframe);
    expectCoaching('menu open');

    escapeToButton(r);
    await appFrame(iframe);
    expectCoaching('after Escape');
    expect(snapshot(r.gs)).to.equal(before);
  });

  it('HMI29: M opens the menu before the first puzzle', async () => {
    let r = null;
    let pressed = null;
    for (let attempt = 0; attempt < 3 && r === null; attempt++) {
      iframe?.remove();
      localStorage.clear();
      localStorage.setItem(DIFF_KEY, JSON.stringify('hard'));
      iframe = createApp('/index.html', WIDE);
      await waitFor(() => iframe.contentDocument?.getElementById('mi-share'), 20000, 'menu mounted');
      const candidate = rig(iframe);
      blurAll(candidate);
      pressed = candidate.key('m');
      if (candidate.gs.getState().puzzle === null) r = candidate;
    }
    expect(r, 'M pressed before the first puzzle in 3 boots').to.not.be.null;

    expectOpened(r, pressed);
    for (const id of ['mi-share', 'mi-reset']) {
      expect(r.$(id).getAttribute('aria-disabled'), id).to.equal('true');
    }

    await waitForPuzzle(iframe, 30000);
    expect(r.menuOpen()).to.be.true;
    for (const id of ['mi-share', 'mi-reset']) {
      expect(r.$(id).hasAttribute('aria-disabled'), id).to.be.false;
    }
  });

  it('HMI30: M opens the menu while generating, from body and from busy Cancel', async function () {
    this.timeout(120000);
    seedKiddie({ difficulty: 'nightmare' });
    const r = await boot(WIDE);
    stallGeneration(r);
    const cancel = await untilCancelShows(r, () => { r.$('btn-new').focus(); r.$('btn-new').click(); });
    await waitFor(() => r.active() === cancel, 2000, 'Cancel focused');

    const expectOpensWhileGenerating = what => {
      expectOpened(r, r.key('m'), what);
      expect(r.gs.getState().generating, what).to.be.true;
      expect(cancel.isConnected && !cancel.hidden, `${what}: Cancel shown`).to.be.true;
      expect(r.$('mi-share').hasAttribute('aria-disabled'), what).to.be.false;
      escapeToButton(r, what);
      expect(r.gs.getState().generating, `${what}, after Escape`).to.be.true;
    };
    expectOpensWhileGenerating('from Cancel');
    blurAll(r);
    expectOpensWhileGenerating('from body');

    cancel.click();
    await appFrame(iframe);
    expect(r.srText()).to.equal('Puzzle search cancelled.');
  });

  it('HMI31: M opens the menu in the win state', async () => {
    seedOneFromSolved();
    const r = await boot(WIDE);
    enter(iframe, FIRST_EMPTY, Number(KIDDIE_SOLUTION[FIRST_EMPTY]));
    expect(r.gs.getState().won).to.be.true;
    // The banner moves focus one frame later; M before that is closed by it.
    await waitFor(() => r.active() === r.$('btn-new'), 3000, 'focus on New Puzzle');

    const e = r.key('m');
    await appFrame(iframe);
    expectOpened(r, e);
    expect(r.gs.getState().won).to.be.true;
    for (const id of ['mi-share', 'mi-reset']) {
      expect(r.$(id).hasAttribute('aria-disabled'), id).to.be.false;
    }
  });

  it('HMI32: M is left to the Difficulty selector and the share-link field', async () => {
    const r = await boot(WIDE);
    const { id } = r.gs.getState().puzzle;

    // (a)
    const select = r.$('difficulty-select');
    const tier = select.value;
    select.focus();
    expect(r.active()).to.equal(select);
    expectIgnored(r, '(a)');
    expect(select.value).to.equal(tier);
    expect(r.gs.getState().generating).to.not.be.ok;
    expect(r.gs.getState().puzzle.id).to.equal(id);

    // (b)
    Object.defineProperty(r.win.navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('denied'); } },
    });
    clickMenuItem(iframe, 'mi-share');
    const field = await waitFor(() => r.$('share-link-field'), 5000, 'link field');
    await waitFor(() => r.active() === field, 2000, 'link field focused');
    const url = field.value;
    expectIgnored(r, '(b)');
    expect(field.value).to.equal(url);
    expect(field.isConnected && !r.$('notice-root').hidden, 'notice shown').to.be.true;

    r.$('btn-new').focus();
    expectOpened(r, r.key('m'), 'control');
  });

  it('HMI33: M is ignored while a confirmation is open, wherever focus is', async () => {
    const r = await boot(WIDE);
    const { id, givens } = r.gs.getState().puzzle;
    enter(iframe, givens.findIndex(g => g === 0), 1);
    r.$('btn-new').focus();
    r.$('btn-new').click();
    const expectIgnoredOverDialog = what => {
      expectIgnored(r, what);
      expect(r.doc.querySelector('#modal-backdrop.open'), what).to.exist;
      expect(r.gs.getState().puzzle.id, what).to.equal(id);
    };

    r.$('modal-cancel').focus();
    expectIgnoredOverDialog('Cancel');
    r.$('modal-confirm').focus();
    expectIgnoredOverDialog('confirm');
    blurAll(r);
    expectIgnoredOverDialog('body');

    r.$('modal-cancel').focus();
    r.key('Escape');
    expect(r.doc.querySelector('#modal-backdrop.open')).to.be.null;
    expectOpened(r, r.key('m'), 'after Escape');
  });

  it('HMI34: M is ignored while Statistics is open, wherever focus is', async () => {
    const r = await boot(WIDE);
    clickMenuItem(iframe, 'mi-stats');
    const expectIgnoredOverStats = what => {
      expectIgnored(r, what);
      expect(r.doc.querySelector('#stats-backdrop.open'), what).to.exist;
    };

    expect(r.active()).to.equal(r.$('stats-close'));
    expectIgnoredOverStats('Close');
    blurAll(r);
    expectIgnoredOverStats('body');

    r.$('stats-close').focus();   // Escape on body does not close Statistics
    r.key('Escape');
    expect(r.doc.querySelector('#stats-backdrop.open')).to.be.null;
    expectOpened(r, r.key('m'), 'after Escape');
  });

  // ── Quick keys (A2) ─────────────────────────────────────────────────

  const LETTERS_COOKIE = /(?:^|; )sudoku\.letterShortcuts=(\w+)/;
  const savedLetters = r => r.doc.cookie.match(LETTERS_COOKIE)?.[1];
  const advertised = r => r.$('menu-button').getAttribute('aria-keyshortcuts');
  const lettersChecked = r => r.$('mi-letters').getAttribute('aria-checked');

  it('HMI35: quick keys turn off and on again', async () => {
    seedKiddie();
    const r = await boot(WIDE);
    const { givens } = r.gs.getState().puzzle;
    const empties = [...Array(81).keys()].filter(i => givens[i] === 0);
    r.gs.dispatch({ type: 'SELECT_CELL', index: empties[0] });
    r.cell(empties[0]).focus();
    const toggleByKey = () => {
      r.openByKey();
      r.key('End');
      expect(r.active()).to.equal(r.$('mi-letters'));
      r.key('Enter');
      expect(r.menuOpen()).to.be.true;
      expect(r.active()).to.equal(r.$('mi-letters'));
    };

    // Off
    const before = snapshot(r.gs);
    toggleByKey();
    await appFrame(iframe);
    expect(r.srText()).to.equal('Quick keys off. P, C and M are inactive.');
    expect(savedLetters(r)).to.equal('off');
    expect(lettersChecked(r)).to.equal('false');
    expect(r.doc.querySelectorAll('[aria-keyshortcuts]')).to.have.length(0);
    expect(snapshot(r.gs)).to.equal(before);
    escapeToButton(r, 'off');

    const spots = {
      'menu button': () => r.$('menu-button').focus(),
      cell: () => r.cell(empties[0]).focus(),
      body: () => blurAll(r),
    };
    for (const [what, focus] of Object.entries(spots)) {
      focus();
      const focused = r.active();
      const snap = snapshot(r.gs);
      for (const k of ['p', 'P', 'c', 'C', 'm', 'M']) {
        const e = r.key(k);
        expect(e.defaultPrevented, `${what} ${k}`).to.be.false;
        expect(snapshot(r.gs), `${what} ${k}`).to.equal(snap);
        expect(r.menuOpen(), `${what} ${k}`).to.be.false;
        expect(r.active(), `${what} ${k}`).to.equal(focused);
      }
    }

    // Other keys and the three buttons still act.
    r.key('5');
    expect(r.gs.getState().pen[empties[0]]).to.equal(5);
    r.key('z', { ctrlKey: true });
    expect(r.gs.getState().pen[empties[0]]).to.equal(0);
    r.key('ArrowDown');
    expect(r.gs.getState().selected).to.not.equal(empties[0]);
    r.$('btn-mode').click();
    expect(r.gs.getState().activeMode).to.equal('pencil');
    r.$('btn-coach').click();
    expect(r.gs.getState().coachSession).to.not.be.null;
    r.gs.dispatch({ type: 'COACH_END', reason: 'session-reset' });

    // On again
    toggleByKey();
    await appFrame(iframe);
    expect(r.srText()).to.equal('Quick keys on. P for pen or pencil, C for Coach, M for menu.');
    expect(savedLetters(r)).to.equal('on');
    expect(advertised(r)).to.equal('M');
    escapeToButton(r, 'on');
    r.key('p');
    expect(r.gs.getState().activeMode).to.equal('pen');
    r.key('c');
    expect(r.gs.getState().coachSession).to.not.be.null;
    expectOpened(r, r.key('m'), 'on again');
  });

  it('HMI36: the quick keys choice persists', async () => {
    const reboot = async () => {
      iframe?.remove();
      return boot(WIDE);
    };
    const expectState = (r, on, what) => {
      expect(advertised(r), what).to.equal(on ? 'M' : null);
      expect(lettersChecked(r), what).to.equal(String(on));
      expect(savedLetters(r), what).to.equal(on ? 'on' : 'off');
      blurAll(r);
    };

    document.cookie = 'sudoku.letterShortcuts=off; path=/';
    let r = await reboot();
    expectState(r, false, 'saved off');
    expectIgnored(r, 'saved off');
    clickMenuItem(iframe, 'mi-letters');

    r = await reboot();
    expectState(r, true, 'turned on');
    expectOpened(r, r.key('m'), 'turned on');
    r.$('mi-letters').click();

    r = await reboot();
    expectState(r, false, 'turned off');

    document.cookie = 'sudoku.letterShortcuts=sideways; path=/';
    r = await reboot();
    expectState(r, true, 'unrecognized');
    expectOpened(r, r.key('m'), 'unrecognized');
  });

  it('HMI37: Quick keys is shown and usable at every width', async () => {
    for (const [width, handShown] of [[400, false], [780, false], [781, true]]) {
      iframe?.remove();
      document.cookie = 'sudoku.letterShortcuts=on; path=/';
      const r = await boot({ width, height: 800 });
      const what = `${width}px`;
      openMenu(iframe);
      await sleep(200);
      const letters = r.$('mi-letters');
      const rect = letters.getBoundingClientRect();
      const hit = r.doc.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      expect(hit?.closest('.mi'), what).to.equal(letters);
      expect(rect.left, what).to.be.at.least(0);
      expect(rect.right, what).to.be.at.most(r.win.innerWidth);
      expect(rect.bottom, what).to.be.at.most(r.win.innerHeight);
      expect(r.$('mi-hand').getClientRects().length > 0, `${what} Left-handed`).to.equal(handShown);

      letters.click();
      expect(lettersChecked(r), what).to.equal('false');
      expect(r.menuOpen(), what).to.be.true;
    }
  });
});

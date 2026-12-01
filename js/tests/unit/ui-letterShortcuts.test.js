/**
 * @fileoverview Unit tests for js/ui/letterShortcuts.js (ULS1–ULS7,
 * tspec-hamburger-menu §2.13).
 */

import {
  letterShortcutsOn,
  applyLetterShortcuts,
  initLetterShortcuts,
  toggleLetterShortcuts,
} from '../../ui/letterShortcuts.js';
import { mount as mountSrLive } from '../../ui/srLive.js';
import * as cookies from '../../persist/cookies.js';

const COOKIE = 'sudoku.letterShortcuts';
const ON_TEXT = 'Quick keys on. P for pen or pencil, C for Coach, M for menu.';
const OFF_TEXT = 'Quick keys off. P, C and M are inactive.';

const nextFrame = () => new Promise(r => requestAnimationFrame(r));

describe('ui/letterShortcuts.js', () => {
  let srLive;

  beforeEach(() => {
    srLive = document.createElement('div');
    srLive.id = 'sr-live';
    document.body.appendChild(srLive);
    mountSrLive(document.body);
  });

  afterEach(() => {
    applyLetterShortcuts(true, false);
    srLive.remove();
  });

  it('ULS1: init with no cookie means on, normalized and silent', async () => {
    applyLetterShortcuts(false, false);
    cookies.remove(COOKIE);
    initLetterShortcuts();
    await nextFrame();
    expect(letterShortcutsOn()).to.be.true;
    expect(cookies.get(COOKIE)).to.equal('on');
    expect(srLive.textContent).to.equal('');
  });

  it('ULS2: init applies a saved off silently', async () => {
    cookies.set(COOKIE, 'off');
    initLetterShortcuts();
    await nextFrame();
    expect(letterShortcutsOn()).to.be.false;
    expect(cookies.get(COOKIE)).to.equal('off');
    expect(srLive.textContent).to.equal('');
  });

  it('ULS3: init treats an unrecognized value as on and normalizes it', () => {
    applyLetterShortcuts(false, false);
    cookies.set(COOKIE, 'sideways');
    initLetterShortcuts();
    expect(letterShortcutsOn()).to.be.true;
    expect(cookies.get(COOKIE)).to.equal('on');
  });

  it('ULS4: init applies a saved on', () => {
    applyLetterShortcuts(false, false);
    cookies.set(COOKIE, 'on');
    initLetterShortcuts();
    expect(letterShortcutsOn()).to.be.true;
  });

  for (const [on, value, text] of [[false, 'off', OFF_TEXT], [true, 'on', ON_TEXT]]) {
    it(`ULS5: apply ${on} sets, saves and announces ${value}`, async () => {
      applyLetterShortcuts(!on, false);
      applyLetterShortcuts(on);
      await nextFrame();
      expect(letterShortcutsOn()).to.equal(on);
      expect(cookies.get(COOKIE)).to.equal(value);
      expect(srLive.textContent).to.equal(text);
    });
  }

  it('ULS6: apply with shouldAnnounce false is silent', async () => {
    applyLetterShortcuts(false, false);
    await nextFrame();
    expect(srLive.textContent).to.equal('');
  });

  it('ULS7: toggle flips, saves and announces each time', async () => {
    for (const [on, value, text] of [[false, 'off', OFF_TEXT], [true, 'on', ON_TEXT]]) {
      toggleLetterShortcuts();
      await nextFrame();
      expect(letterShortcutsOn(), value).to.equal(on);
      expect(cookies.get(COOKIE)).to.equal(value);
      expect(srLive.textContent).to.equal(text);
    }
  });
});

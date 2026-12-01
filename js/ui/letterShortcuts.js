/**
 * @fileoverview Quick keys setting: whether the single-letter shortcuts P
 * (pen/pencil), C (Coach) and M (menu) act, with cookie persistence. The menu's
 * Quick keys item toggles it.
 */

import * as cookies from '../persist/cookies.js';
import { announce } from './srLive.js';

const COOKIE_NAME = 'sudoku.letterShortcuts';

const ANNOUNCE_ON = 'Quick keys on. P for pen or pencil, C for Coach, M for menu.';
const ANNOUNCE_OFF = 'Quick keys off. P, C and M are inactive.';

let _on = true;

/** @returns {boolean} Whether the quick keys are on. */
export function letterShortcutsOn() {
  return _on;
}

/**
 * Turns the quick keys on or off and persists the choice.
 *
 * @param {boolean} on
 * @param {boolean} [shouldAnnounce=true]
 */
export function applyLetterShortcuts(on, shouldAnnounce = true) {
  _on = on;
  cookies.set(COOKIE_NAME, on ? 'on' : 'off');
  if (shouldAnnounce) {
    announce(on ? ANNOUNCE_ON : ANNOUNCE_OFF);
  }
}

/** Applies the saved choice silently; a missing or unrecognized value means on. */
export function initLetterShortcuts() {
  applyLetterShortcuts(cookies.get(COOKIE_NAME) !== 'off', false);
}

/** Flips the setting, saves it, and announces it. */
export function toggleLetterShortcuts() {
  applyLetterShortcuts(!_on);
}

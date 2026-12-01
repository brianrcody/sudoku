/**
 * @fileoverview Unit tests for js/ui/srLive.js (UL1–UL7).
 */

import { mount, announce, muted } from '../../ui/srLive.js';

describe('ui/srLive.js', () => {
  let root;
  let region;

  beforeEach(() => {
    root = document.createElement('div');
    region = document.createElement('div');
    region.id = 'sr-live';
    region.setAttribute('aria-live', 'assertive');
    region.setAttribute('aria-atomic', 'true');
    root.appendChild(region);
    document.body.appendChild(root);
    mount(root);
  });

  afterEach(() => {
    root?.remove();
    root = null;
    region = null;
  });

  // UL1: announce writes text to region (after rAF)
  it('UL1: announce writes the given text to the live region', async () => {
    announce('hello world');
    // announce uses rAF internally — wait for it.
    await new Promise(r => requestAnimationFrame(r));
    expect(region.textContent).to.equal('hello world');
  });

  // UL2: Double announce re-announces the same message
  it('UL2: announcing the same message twice clears then re-sets the region', async () => {
    announce('test');
    await new Promise(r => requestAnimationFrame(r));
    expect(region.textContent).to.equal('test');

    announce('test');
    // After the second announce, the region is cleared first (synchronously)
    // then set in the next rAF.
    expect(region.textContent).to.equal(''); // cleared synchronously
    await new Promise(r => requestAnimationFrame(r));
    expect(region.textContent).to.equal('test'); // re-set
  });

  // UL3: Region attrs
  it('UL3: the page\'s live region is assertive and atomic, with no role to contradict it', async () => {
    const html = await (await fetch('/index.html')).text();
    const live = new DOMParser().parseFromString(html, 'text/html').getElementById('sr-live');
    expect(live.getAttribute('aria-live')).to.equal('assertive');
    expect(live.getAttribute('aria-atomic')).to.equal('true');
    expect(live.hasAttribute('role')).to.be.false;
  });

  const twoFrames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  it('UL4: announce inside muted leaves the region unchanged', async () => {
    region.textContent = 'before';

    muted(() => announce('x'));
    await twoFrames();

    expect(region.textContent).to.equal('before');
  });

  it('UL5: announce works again after muted returns', async () => {
    muted(() => {});

    announce('after');
    await twoFrames();

    expect(region.textContent).to.equal('after');
  });

  it('UL6: muted rethrows and still restores announcing', async () => {
    const failure = new Error('inside');

    expect(() => muted(() => { throw failure; })).to.throw(failure);
    announce('after');
    await twoFrames();

    expect(region.textContent).to.equal('after');
  });

  it('UL7: an inner muted call returning does not unmute the outer one', async () => {
    region.textContent = 'before';

    muted(() => {
      muted(() => {});
      announce('x');
    });
    await twoFrames();

    expect(region.textContent).to.equal('before');
  });
});

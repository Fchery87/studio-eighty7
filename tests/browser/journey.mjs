import assert from 'node:assert/strict';
import { browser } from './studio.mjs';

// AC-9: exercise native keyboard, pointer, focus and audio across section boundaries.
await browser(async ({ send, run, navigate, capture }) => {
  const wait = condition => run(`new Promise((resolve, reject) => {
    const deadline = performance.now() + 5000;
    function check() {
      if (${condition}) resolve(true);
      else if (performance.now() > deadline) reject(Error(${JSON.stringify(condition)}));
      else requestAnimationFrame(check);
    }
    check();
  })`);

  async function key(code) {
    const [windowsVirtualKeyCode, text] = { Tab: [9, ''], Enter: [13, '\r'], Space: [32, ' '], ArrowRight: [39, ''] }[code];
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', {
        type, code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode, text: type === 'keyDown' ? text : '',
      });
    }
  }

  async function tabTo(selector) {
    for (let i = 0; i < 40; i++) {
      await key('Tab');
      if (await run(`document.activeElement.matches('${selector}')`)) {
        return wait('focusVisible()');
      }
    }
    assert.fail(`Tab did not reach ${selector}`);
  }

  async function click(selector) {
    const point = await run(`center($('${selector}'))`);
    assert.ok(point, `Obscured ${selector}`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    }
  }

  const reduce = enabled => send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: enabled ? 'reduce' : 'no-preference' }],
  });

  for (const width of [390, 820, 1280]) {
    console.log(`AC-9: ${width}px`);
    await navigate(width);
    await run(`
      window.$ = s => document.querySelector(s);
      window.center = el => {
        if (!el) return false;
        const {left, top, width, height, bottom, right} = el.getBoundingClientRect();
        const x = left + width/2, y = top + height/2;
        return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight &&
          el.contains(document.elementFromPoint(x,y)) && {x,y};
      };
      window.focusVisible = () => {
        const el = document.activeElement;
        const target = el.matches('[type=radio]') ? el.nextElementSibling : el;
        return el.matches(':focus-visible') && center(target) &&
          parseFloat(getComputedStyle(target).outlineWidth) >= 2;
      };
      window.motion = state => ['.vinyl svg', '.waveform i'].every(s =>
        $(s)?.getAnimations()[0]?.playState === state);
      window.transport = label => ['header', 'main section:first-child', '#listen'].every(s =>
        $(s + ' button[aria-label="' + label + '"]'));
      // Only the first attempt fails. Retry must use the native player.
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        HTMLMediaElement.prototype.play = play;
        return Promise.reject(new Error('Synthetic playback failure'));
      };
    `);
    await wait(`$('#services button[aria-label="Book Mixing"]') && $('main button[aria-label=Play]:enabled')`);
    assert.ok(await run(`$('audio').paused && motion('paused') && document.documentElement.scrollWidth <= innerWidth`));
    await tabTo('main button[aria-label=Play]');
    await capture(width, 'hero');
    await key('Enter');
    await wait(`transport('Retry') && $('[role=alert]').textContent.includes('Try again') && focusVisible()`);
    await key('Space');
    await wait(`transport('Pause') && $('audio').currentTime > 0 && motion('running') && focusVisible()`);
    await key('Enter');
    await wait(`transport('Play') && $('audio').paused && motion('paused') && focusVisible()`);
    await click('main button[aria-label=Play]');
    await wait(`motion('running')`);
    await reduce(true);
    await wait(`motion('paused') && !$('audio').paused`);
    await reduce(false);
    await wait(`motion('running')`);
    await click('main button[aria-pressed]');
    await wait(`motion('paused') && !$('audio').paused`);
    await click('main button[aria-pressed]');
    await wait(`motion('running')`);

    const mixing = '#services button[aria-label="Book Mixing"]';
    await tabTo(mixing);
    await wait(`motion('paused') && !$('audio').paused && center($('header [aria-label=Pause]'))`);
    await capture(width, 'services');
    await key('Enter');
    const selected = `$('#book input[value=Mixing]:checked:focus')`;
    await wait(`${selected} && focusVisible()`);
    const { nodes } = await send('Accessibility.getFullAXTree');
    const radio = nodes.find(n => n.role.value === 'radio' && n.name.value === 'Mixing');
    assert.equal(radio?.properties.find(p => p.name === 'checked')?.value.value, 'true');
    await capture(width, 'book');

    await run(`$('#services').scrollIntoView({behavior:'instant'})`);
    await click('header button[aria-label=Pause]');
    await wait(`transport('Play') && $('audio').paused`);
    await click('header button[aria-label=Play]');
    await wait(`transport('Pause') && !$('audio').paused`);
    await click(mixing);
    await wait(`${selected} && center(document.activeElement.labels[0])`);
    await key('ArrowRight');
    await wait(`$('#book input[value=Mastering]:checked:focus') && focusVisible()`);
    await tabTo('#name');
    await key('Space');
    assert.ok(await run(`$('#name').value === ' ' && !$('audio').paused && transport('Pause')`));
    assert.ok(await run('document.documentElement.scrollWidth <= innerWidth'));
  }
});

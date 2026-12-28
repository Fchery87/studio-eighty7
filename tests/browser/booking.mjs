import assert from 'node:assert/strict';
import { browser } from './studio.mjs';

const requests = [];
const pending = [];
const draft = { name: 'Test Artist', email: 'artist@example.invalid', message: 'First line\nSecond line', service: 'Mixing' };
const reply = (status, data) => pending.shift()?.(status, JSON.stringify(data));

await browser(async ({ send, navigate, run, capture }) => {
  const wait = (condition, timeout = 5000) => run(`new Promise((resolve, reject) => {
    const end = performance.now() + ${timeout};
    function check() {
      if (${condition}) resolve(true);
      else if (performance.now() > end) reject(Error(${JSON.stringify(condition)}));
      else requestAnimationFrame(check);
    }
    check();
  })`);
  async function key(code) {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', {
      type, code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: { Enter: 13, Tab: 9, Space: 32 }[code],
      text: type === 'keyDown' ? { Enter: '\r', Tab: '', Space: ' ' }[code] : '',
    });
  }
  const fill = (id, value) => run(`(() => {
    const el = document.getElementById('${id}');
    const setter = Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set;
    setter.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const submit = () => run(`document.querySelector('#book form').requestSubmit()`);
  for (const width of [390, 1280]) {
    requests.length = 0; pending.length = 0;
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await navigate(width);
    await wait(`document.querySelector('[aria-label="Book Mixing"]')`);
    await run(`document.querySelector('[aria-label="Book Mixing"]').focus()`);
    await key('Enter');
    await wait(`document.querySelector('input[value=Mixing]:checked:focus')`);
    await fill('name', '  Test Artist  ');
    await fill('email', ' ARTIST@example.invalid ');
    await fill('message', '          ');
    await submit();
    await wait(`!!document.querySelector('#message[aria-invalid=true]')`);
    assert.equal(requests.length, 0, 'Whitespace message must not be sent');
    await fill('message', draft.message);
    assert.equal(await run(`document.getElementById('message').value`), draft.message);
    await submit();
    await wait(`document.querySelector('#book button[type=submit]').disabled`);
    assert.equal(requests.length, 1);
    assert.deepEqual(requests[0].data, draft);
    await run(`document.querySelector('#book form').requestSubmit()`);
    await wait(`document.querySelector('select') || document.querySelector('#book [role=status]')?.textContent.includes('Sending')`);
    assert.equal(requests.length, 1, 'Pending submit must not duplicate requests');
    assert.equal(await run(`document.getElementById('name').disabled && document.getElementById('message').disabled && document.getElementById('email').disabled`), true);
    assert.equal(await run(`document.querySelector('#services button').disabled`), true);
    reply(502, { success: false, uncertain: true, message: 'Ignore untrusted copy' });
    await wait(`document.querySelector('#book [role=alert]')?.textContent.includes('Check your inbox')`);
    assert.equal(await run(`document.getElementById('name').value`), '  Test Artist  ');
    assert.equal(await run(`document.getElementById('email').value`), 'ARTIST@example.invalid');
    assert.equal(await run(`document.getElementById('message').value`), draft.message);
    assert.equal(await run(`document.querySelector('input[value=Mixing]').checked`), true);
    assert.equal(await run(`!!document.querySelector('#book [role=alert] a[href^="mailto:info@studioeighty7.com"]')`), true);
    await capture(width, 'booking-error');
    await submit();
    await wait(`document.querySelector('#book button[type=submit]').textContent.includes('Sending')`);
    reply(503, { success: false, message: 'untrusted' });
    await wait(`document.querySelector('#book [role=alert]')?.textContent.includes('temporarily unavailable')`);
    assert.equal(await run(`document.getElementById('message').value`), draft.message);
    await submit();
    await wait(`document.querySelector('#book button[type=submit]').textContent.includes('Sending')`);
    reply(200, { success: false });
    await wait(`document.querySelector('#book [role=alert]')?.textContent.includes('Check your inbox')`);
    assert.equal(await run(`document.getElementById('message').value`), draft.message);
    await submit();
    await wait(`document.querySelector('#book button[type=submit]').textContent.includes('Sending')`);
    reply(200, { success: true, message: 'untrusted' });
    await wait(`document.querySelector('#book h3')?.textContent === 'Enquiry received'`);
    assert.equal(await run(`document.querySelector('#book [role=status]').textContent.includes('not yet a confirmed booking')`), true);
    assert.equal(await run(`document.querySelector('input[value=Mixing]:checked')`), null);
    await run(`document.querySelector('#book button').click()`);
    await wait(`document.getElementById('message') && document.getElementById('message').value === ''`);
    assert.equal(await run(`document.querySelector('#services button').disabled`), false);
    const requestCount = requests.length;
    assert.equal(requestCount, 4);
    assert.match(requests[0].data.message, /\n/);
    assert.equal(requests[0].data.service, 'Mixing');
  }
}, { contact: (body, replyWith) => { requests.push({ data: JSON.parse(body) }); pending.push(replyWith); } });

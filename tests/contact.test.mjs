import assert from 'node:assert/strict';
import test from 'node:test';
import { submitEnquiry } from '../services/contactService.ts';

const payload = { name: 'Artist', email: 'artist@example.invalid', message: 'A valid message', service: 'Mixing' };
const respond = (status, data) => async () => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

test('AC-5: only explicit HTTP 200 success is accepted', async () => {
  assert.deepEqual(await submitEnquiry(payload, { fetchImpl: respond(200, { success: true, ignored: 'untrusted' }) }),
    { kind: 'accepted', message: 'Enquiry received' });
  for (const [status, data] of [[200, { success: false }], [200, { success: 'true' }], [201, { success: true }], [500, { success: true }]]) {
    const result = await submitEnquiry(payload, { fetchImpl: respond(status, data) });
    assert.equal(result.kind, 'failed');
    assert.equal(result.uncertain, true);
  }
});

test('AC-5: statuses and untrusted text map to fixed safe messages', async () => {
  const unsafe = 'provider password secret@example.invalid';
  assert.deepEqual(await submitEnquiry(payload, { fetchImpl: respond(400, { field: 'email', message: unsafe }) }),
    { kind: 'invalid', field: 'email', message: 'Enter a valid email address.' });
  assert.equal((await submitEnquiry(payload, { fetchImpl: respond(400, { field: 'other', message: unsafe }) })).kind, 'failed');
  assert.equal((await submitEnquiry(payload, { fetchImpl: respond(429, { message: unsafe }) })).uncertain, false);
  assert.equal((await submitEnquiry(payload, { fetchImpl: respond(503, { message: unsafe }) })).uncertain, false);
  assert.deepEqual(await submitEnquiry(payload, { fetchImpl: respond(502, { uncertain: false, message: unsafe }) }),
    { kind: 'failed', uncertain: false, message: 'Your message wasn’t sent. Try again or email info@studioeighty7.com.' });
  for (const result of [
    await submitEnquiry(payload, { fetchImpl: respond(502, { uncertain: true, message: unsafe }) }),
    await submitEnquiry(payload, { fetchImpl: respond(500, { message: unsafe }) }),
    await submitEnquiry(payload, { fetchImpl: async () => new Response('not json', { status: 200 }) }),
    await submitEnquiry(payload, { fetchImpl: async () => { throw Error(unsafe); } }),
  ]) {
    assert.equal(result.uncertain, true);
    assert.doesNotMatch(result.message, /provider|password|secret/);
    assert.match(result.message, /Check your inbox before resending/);
  }
});

test('AC-5: timeout aborts the request and returns an uncertain failure without retrying', async () => {
  let calls = 0;
  const result = await submitEnquiry(payload, { timeoutMs: 5, fetchImpl: (_url, init) => {
    calls++;
    return new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
  } });
  assert.equal(calls, 1);
  assert.equal(result.kind, 'failed');
  assert.equal(result.uncertain, true);
});

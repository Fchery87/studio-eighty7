import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { contactRouter } from '../dist/contactRouter.js';
import { configuredSender, DeliveryError } from '../dist/smtp.js';

const env = {
  SMTP_HOST: 'mail.example.test', SMTP_PORT: '587', SMTP_USER: 'fixture', SMTP_PASS: 'fake-only',
  SMTP_FROM: 'sender@example.test', SMTP_TO: 'studio@example.test',
};
const enquiry = { name: ' Artist ', email: ' ART@example.test ', service: ' Mix ', message: ' First line\r\nNext <line> ' };

async function endpoint(t, send, options = {}) {
  const app = express();
  const { onRequest, ...routerOptions } = options;
  if (onRequest) app.use((_req, _res, next) => { onRequest(); next(); });
  app.use(contactRouter(send, { timeoutMs: 60, rateLimitMax: 100, ...routerOptions }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  return async (data = enquiry) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: typeof data === 'string' ? data : JSON.stringify(data),
    });
    return { status: response.status, body: await response.json() };
  };
}

test('AC-1: wait for authenticated studio acceptance, ignoring caller routing', async t => {
  const started = Promise.withResolvers();
  const acceptance = Promise.withResolvers();
  let transport;
  const post = await endpoint(t, configuredSender(env, options => {
    transport = options;
    return { sendMail(mail) { started.resolve(mail); return acceptance.promise; } };
  }));
  const pending = post({ ...enquiry, to: 'other@example.test', bcc: 'other@example.test' });
  const mail = await Promise.race([started.promise, pending]);
  assert.deepEqual(transport.auth, { user: env.SMTP_USER, pass: env.SMTP_PASS });
  assert.deepEqual(mail, {
    from: env.SMTP_FROM, to: env.SMTP_TO, replyTo: 'art@example.test', subject: 'Studio booking enquiry',
    text: 'Name: Artist\nEmail: art@example.test\nService: Mix\n\nFirst line\nNext <line>',
  });
  let settled = false;
  pending.then(() => { settled = true; });
  await started.promise;
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(settled, false, 'must not confirm before SMTP acceptance');
  acceptance.resolve({ accepted: [env.SMTP_TO] });
  const result = await pending;
  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
});

test('AC-1: sender accepts only confirmed delivery to the studio and classifies failures', async () => {
  let mail;
  const sender = configuredSender(env, () => ({ sendMail(value) {
    mail = value;
    return mail.replyTo === 'reject@example.test' ? Promise.reject(Object.assign(Error('no'), { responseCode: 550 })) :
      mail.replyTo === 'uncertain@example.test' ? Promise.reject(Object.assign(Error('no'), { responseCode: 451 })) :
      Promise.resolve(mail.replyTo === 'missing@example.test' ? { accepted: [], rejected: [] } : { accepted: [env.SMTP_TO] });
  } }));
  const base = { ...enquiry, service: undefined };
  await sender({ ...base, service: undefined });
  assert.equal(mail.to, env.SMTP_TO);
  await sender({ ...base, replyTo: 'wrong', email: 'second@example.test' });
  await assert.rejects(sender({ ...base, email: 'reject@example.test' }), { uncertain: false });
  await assert.rejects(sender({ ...base, email: 'uncertain@example.test' }), { uncertain: true });
  await assert.rejects(sender({ ...base, email: 'missing@example.test' }), { uncertain: true });
});

test('AC-2: reject blank and malformed enquiries without calling SMTP; preserve multiline text', async t => {
  let calls = 0;
  const post = await endpoint(t, async data => { calls++; assert.equal(data.message, 'One <two>\nThree'); });
  for (const message of ['', ' short ', ' '.repeat(20), 'x'.repeat(1001)]) {
    const result = await post({ ...enquiry, message });
    assert.equal(result.status, 400, message);
    assert.equal(result.body.success, false);
  }
  for (const [field, value] of [['name', 'A'], ['name', 'Name\r\nBcc: evil'], ['email', 'no'], ['service', 'a\nbcc: x'], ['service', 'x'.repeat(101)]]) {
    assert.equal((await post({ ...enquiry, [field]: value })).status, 400, field);
  }
  assert.equal(calls, 0);
  assert.equal((await post({ ...enquiry, message: 'One <two>\r\nThree' })).status, 200);
  assert.equal(calls, 1);
});

test('AC-2: malformed and oversized JSON stay private and validation errors rate limit', async t => {
  const post = await endpoint(t, async () => { throw Error('must not send'); }, { rateLimitMax: undefined });
  assert.deepEqual(await post('[object Object]'), { status: 400, body: { success: false, error: 'Invalid JSON', message: 'Send a valid JSON enquiry.' } });
  assert.equal((await post({ ...enquiry, message: 'x'.repeat(11000) })).status, 413);
  assert.equal((await post({ ...enquiry, email: 'bad' })).status, 400);
  assert.equal((await post({ ...enquiry, email: 'bad' })).status, 429);
  assert.equal((await post({ ...enquiry, email: 'bad' })).status, 429);
  assert.equal((await post({ ...enquiry, email: 'bad' })).status, 429);
});

test('AC-2: missing configuration is unavailable; transient and certain failures report safely', async t => {
  const unavailable = await endpoint(t, null);
  assert.equal((await unavailable()).status, 503);
  const error = 'secret@example.test password provider';
  for (const [thrown, uncertain] of [[Object.assign(Error(error), { responseCode: 550 }), false], [new Error(error), true]]) {
    const post = await endpoint(t, async () => { throw thrown instanceof DeliveryError ? thrown : new DeliveryError(uncertain); });
    const result = await post();
    assert.equal(result.status, 502);
    assert.equal(result.body.success, false);
    assert.equal(result.body.uncertain, uncertain);
    assert.doesNotMatch(JSON.stringify(result), /secret|password|provider/);
  }
});

test('AC-3: concurrent and recent accepted copies deliver once, then expire', async t => {
  let clock = 0, calls = 0;
  const acceptance = Promise.withResolvers();
  let entered = 0;
  const allEntered = Promise.withResolvers();
  const post = await endpoint(t, async () => { calls++; await acceptance.promise; }, {
    now: () => clock, rateLimitMax: 5, onRequest: () => { if (++entered === 3) allEntered.resolve(); },
  });
  const pending = [post(), post(), post()];
  await allEntered.promise;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 1, 'concurrent requests must share one in-flight handoff');
  acceptance.resolve();
  const outcomes = await Promise.all(pending);
  assert.deepEqual(outcomes.map(x => x.status), [200, 200, 200]);
  assert.equal(calls, 1);
  assert.equal((await post()).status, 200);
  assert.equal(calls, 1);
  clock = 300001;
  assert.equal((await post()).status, 200);
  assert.equal(calls, 2);
});

test('AC-3: definitive failure allows retry; ambiguous result holds the request for five minutes', async t => {
  let clock = 100, calls = 0, uncertain = false;
  const post = await endpoint(t, async () => {
    calls++;
    if (uncertain) throw new DeliveryError(true);
    throw new DeliveryError(false);
  }, { now: () => clock });
  assert.equal((await post()).body.uncertain, false);
  assert.equal((await post()).body.uncertain, false);
  assert.equal(calls, 2);
  uncertain = true;
  assert.equal((await post()).body.uncertain, true);
  assert.equal((await post()).body.uncertain, true);
  assert.equal(calls, 3);
  clock += 300001;
  assert.equal((await post()).body.uncertain, true);
  assert.equal(calls, 4);
});

test('AC-3: duplicate cache is bounded and fails closed', async t => {
  let calls = 0;
  const post = await endpoint(t, async () => { calls++; }, { rateLimitMax: 1000 });
  for (let i = 0; i < 500; i++) {
    const result = await post({ ...enquiry, message: `Synthetic enquiry number ${i}` });
    assert.equal(result.status, 200);
  }
  const full = await post({ ...enquiry, message: 'A new enquiry beyond capacity' });
  assert.equal(full.status, 503);
  assert.equal(calls, 500);
});

test('INV-1: required TLS, bounded timeouts and valid configuration are enforced', () => {
  for (const [port, secure] of [[465, true], [587, false]]) {
    let config;
    configuredSender({ ...env, SMTP_PORT: String(port) }, options => { config = options; return { sendMail() {} }; });
    assert.equal(config.secure, secure);
    assert.equal(config.requireTLS, true);
    assert.equal(config.forceAuth, true);
    assert.equal(config.tls.rejectUnauthorized, true);
    assert.equal(config.disableFileAccess, true);
    assert.equal(config.disableUrlAccess, true);
    assert.ok(config.connectionTimeout <= 20000 && config.socketTimeout <= 20000);
  }
  for (const bad of [{ ...env, SMTP_PORT: '25' }, { ...env, SMTP_HOST: 'bad host' }, { ...env, SMTP_FROM: 'a@example.test\r\nBcc:evil@example.test' }, { ...env, SMTP_FROM: 'a@b.co,c@d.co' }, { ...env, SMTP_TO: 'a@b@c.co' }, { ...env, SMTP_TO: 'a;b@c.co' }, { ...env, SMTP_USER: '' }, { SMTP_HOST: env.SMTP_HOST }]) {
    let called = false;
    assert.throws(() => configuredSender(bad, () => { called = true; return { sendMail() {} }; }));
    assert.equal(called, false);
  }
});

test('AC-2/3: reply times out without retrying or leaking, and clears only after expiry', async t => {
  let calls = 0;
  const post = await endpoint(t, () => { calls++; return new Promise(() => {}); });
  const first = await post();
  assert.equal(first.status, 502);
  assert.equal(first.body.uncertain, true);
  assert.equal((await post()).body.uncertain, true);
  assert.equal(calls, 1);
});

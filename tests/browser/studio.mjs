import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const origin = 'http://studio.invalid';
const image = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>';
const fixtures = {
  '/wp/v2/track': [{ id: 1, title: { rendered: 'Velvet Hours' }, content: { rendered: '' },
    acf: { artist: 'Studio Eighty7', audio_url: '/test.wav', album_art: '/test.svg' } }],
  '/wp/v2/service': ['Production', 'Mixing', 'Mastering'].map((title, id) => ({
    id: id + 1, title: { rendered: title }, excerpt: { rendered: 'A focused studio session.' },
  })),
  '/wp/v2/album': [],
};

// Twenty seconds of mono PCM, 8 kHz, 16 bits.
const wave = Buffer.alloc(44 + 20 * 16000);
wave.write('RIFF');
wave.writeUInt32LE(wave.length - 8, 4);
wave.write('WAVEfmt ', 8);
wave.writeUInt32LE(16, 16);
wave.writeUInt16LE(1, 20);
wave.writeUInt16LE(1, 22);
wave.writeUInt32LE(8000, 24);
wave.writeUInt32LE(16000, 28);
wave.writeUInt16LE(2, 32);
wave.writeUInt16LE(16, 34);
wave.write('data', 36);
wave.writeUInt32LE(wave.length - 44, 40);
for (let i = 44; i < wave.length; i += 2) wave.writeInt16LE(1200 * Math.sin(i * 0.1), i);

function fixture(request) {
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.origin + url.pathname === 'https://studioeighty7.com/index.php') {
    const data = fixtures[url.searchParams.get('rest_route')];
    if (Array.isArray(data)) return ['application/json', JSON.stringify(data)];
  }
  if (url.hostname === 'images.unsplash.com') return ['image/svg+xml', image];
  if (url.origin !== origin) return;
  const path = url.pathname;
  if (path === '/') return ['text/html; charset=utf-8', readFileSync('dist/index.html', 'utf8').replace(/<link[^>]*https:[^>]*>/gs, '')];
  if (/^\/assets\/[\w.-]+\.(js|css)$/.test(path)) {
    return [path.endsWith('.js') ? 'application/javascript' : 'text/css', readFileSync('dist' + path)];
  }
  if (path === '/favicon.ico' || path === '/test.svg') return ['image/svg+xml', image];
  if (path === '/test.wav') return ['audio/wav', wave];
}

export async function browser(test, { contact } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'studio-'));
  const chrome = spawn(process.env.CHROME || 'google-chrome-stable', [
    '--headless', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND',
    '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let socket;
  try {
    await once(chrome, 'spawn');
    let endpoint;
    for await (const line of createInterface({ input: chrome.stderr })) {
      if (line.includes('DevTools listening on')) { endpoint = line.split(' ').at(-1); break; }
    }
    assert.ok(endpoint, 'Chrome failed to start');
    const pages = await (await fetch(`http://${new URL(endpoint).host}/json/list`)).json();
    socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
    await once(socket, 'open');
    const pending = new Map();
    const faults = [];
    let sequence = 0;
    function send(method, params = {}) {
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    }
    socket.onmessage = ({ data }) => {
      const { id, method, params, result, error } = JSON.parse(data);
      if (id) {
        const { resolve, reject } = pending.get(id);
        pending.delete(id);
        return error ? reject(Error(error.message)) : resolve(result);
      }
      if (method === 'Runtime.exceptionThrown' || (method === 'Runtime.consoleAPICalled' && params.type === 'error')) {
        faults.push(params);
      }
      // No request continues to the network. Only the booking test opts into contact POSTs.
      if (method !== 'Fetch.requestPaused') return;
      const { request, requestId } = params;
      if (contact && request.method === 'POST' && request.url === `${origin}/api/contact`) {
        contact(request.postData, (responseCode, body) => send('Fetch.fulfillRequest', {
          requestId, responseCode, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
          body: Buffer.from(body).toString('base64'),
        }));
        return;
      }
      const response = fixture(request);
      if (!response) faults.push(`${request.method} ${request.url}`);
      const [type, body] = response || ['text/plain', 'Unexpected request'];
      send('Fetch.fulfillRequest', {
        requestId, responseCode: response ? 200 : 404,
        responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Access-Control-Allow-Origin', value: '*' }],
        body: Buffer.from(body).toString('base64'),
      }).catch(error => faults.push(error));
    };
    await send('Runtime.enable');
    await send('Fetch.enable');
    async function run(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      assert.deepEqual(faults, []);
      if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    }
    async function navigate(width) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: false });
      await send('Page.navigate', { url: `${origin}/?width=${width}` });
    }
    async function capture(width, name) {
      if (!process.env.SHOTS) return;
      const { data } = await send('Page.captureScreenshot');
      writeFileSync(join(process.env.SHOTS, `${name}-${width}.png`), Buffer.from(data, 'base64'));
    }
    await test({ send, run, navigate, capture });
    assert.deepEqual(faults, []);
  } finally {
    socket?.close();
    if (chrome.pid && chrome.exitCode === null && chrome.signalCode === null) {
      chrome.kill();
      await once(chrome, 'exit');
    }
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}

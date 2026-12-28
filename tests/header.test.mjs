import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  cacheDir: 'node_modules/.vite-header-test',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'selected-track',
    enforce: 'pre',
    load(id) {
      if (id.endsWith('/player/PlayerProvider.tsx')) {
        return `export const player = {}; export const usePlayer = () => player;`;
      }
    },
  }],
});
after(() => vite.close());
const { default: Header } = await vite.ssrLoadModule('/components/Header.tsx');
const { player } = await vite.ssrLoadModule('/components/player/PlayerProvider.tsx');
const title = 'Midnight Drive (Extended Studio Session)';
player.track = { id: '3', title, audioUrl: '/audio2.wav' };

test('AC-5: one sticky transport keeps the full selected title and current action', () => {
  for (const [status, action] of Object.entries({ playing: 'Pause', paused: 'Play', loading: 'Cancel loading', error: 'Retry' })) {
    player.status = status;
    const header = renderToStaticMarkup(createElement(Header, { sections: [] }));
    assert.equal(header.split(`aria-label="${action}"`).length - 1, 1, status);
    assert.ok(header.includes(`title="${title}"`));
    assert.ok(header.includes(`>${title}</`));
    assert.doesNotMatch(header, /aria-live|role="status"/);
  }
});

import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  cacheDir: 'node_modules/.vite-vinyl-test',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const { default: Hero } = await vite.ssrLoadModule('/components/Hero.tsx');
const { PlayerProvider } = await vite.ssrLoadModule('/components/player/PlayerProvider.tsx');
const hero = renderToStaticMarkup(createElement(PlayerProvider, null, createElement(Hero)));

test('AC-3: the loading sleeve keeps Play first and both graphics decorative', () => {
  assert.equal(hero.match(/<button[^>]+aria-label="([^"]+)"/)?.[1], 'Play');
  assert.ok(hero.includes('Loading tracks…'));
  assert.equal(hero.match(/<div aria-hidden="true"/g)?.length, 2);
  assert.ok(hero.includes('>87<'));
});

test('AC-10: the session starts with motion enabled and a separate elapsed time', () => {
  assert.ok(hero.includes('aria-pressed="true"'));
  assert.ok(hero.includes('Motion'));
  assert.ok(hero.includes('aria-label="Elapsed time"'));
  assert.ok(hero.includes('>0:00<'));
});

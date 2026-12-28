import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  cacheDir: 'node_modules/.vite-services-test',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const { default: Contact } = await vite.ssrLoadModule('/components/Contact.tsx');
const { default: Services } = await vite.ssrLoadModule('/components/Services.tsx');

test('AC-7: duplicate and reserved titles share one radio but keep each CMS row', () => {
  const data = ['Mixing', 'Mixing', 'Something else'].map((title, id) => ({ id: String(id), title, description: '' }));
  const form = renderToStaticMarkup(createElement(Contact, { services: data, selectedService: 'Mixing' }));
  assert.equal(form.match(/type="radio"/g)?.length, 2);
  assert.equal(form.match(/checked=""/g)?.length, 1);
  const rows = renderToStaticMarkup(createElement(Services, { services: { status: 'ready', data } }));
  assert.equal(rows.match(/<button type="button"/g)?.length, 3);
});

for (const [services, message] of [
  [{ status: 'loading' }, /role="status"[^>]*>Loading services/],
  [{ status: 'ready', data: [] }, /role="status"[^>]*>No services/],
  [{ status: 'error' }, /role="alert".*Try again/],
]) {
  test(`AC-8: announce ${services.data ? 'empty' : services.status} services and link to Book`, () => {
    const section = renderToStaticMarkup(createElement(Services, { services }));
    assert.match(section, message);
    assert.match(section, /href="#book"/);
    const form = renderToStaticMarkup(createElement(Contact, { services: services.data ?? null }));
    assert.match(form, /type="radio"[^>]*value="Something else"/);
  });
}

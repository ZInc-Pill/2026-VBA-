import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { build } = require(require.resolve('esbuild', { paths: [dirname(require.resolve('vite'))] }));
const out = resolve('.local-preview/existing-seo-tests');
mkdirSync(out, { recursive: true });
for (const name of ['server', 'metadata', 'published']) await build({ entryPoints: [`src/seo/${name}.ts`], outfile: `${out}/${name}.mjs`, bundle: true, platform: 'node', format: 'esm', packages: 'external' });
const { createExistingSeoHandler } = await import(pathToFileURL(`${out}/server.mjs`).href);
const { pages, existingPageKeys, renderSeoHead, applyPageSeo } = await import(pathToFileURL(`${out}/metadata.mjs`).href);
const { publishedSiteSeo } = await import(pathToFileURL(`${out}/published.mjs`).href);
const id = n => `70000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const fixture = () => ({ publications: Object.entries(pages).map(([path, p], i) => ({
  entry_id: id(i), translation_id: id(i + 10), revision_id: id(i + 20), kind: 'page', locale: 'en', slug: 'site-seo-' + existingPageKeys[path].split(':')[1],
  published_at: '2026-10-18T00:00:00Z', updated_at: '2026-10-18T00:00:00Z',
  snapshot: { entry_id: id(i), kind: 'page', locale: 'en', slug: 'site-seo-' + existingPageKeys[path].split(':')[1], sort_order: i,
    content: { schema_version: 1, title: p.title, summary: p.description, introduction: '',
      body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: p.description }] }] },
      data: { page_key: existingPageKeys[path] }, media: [], links: [], seo: { ...p, noindex: false } } },
})), media: [] });
const shell = '<!doctype html><html lang="en" data-seo-indexable="false"><head><!-- seo:start -->STALE<!-- seo:end --><link rel="icon" href="/icons/favicon.ico"></head><body><div id="root"></div><script src="/assets/original.js"></script></body></html>';
const env = { CONTEXT: 'production', CMS_PUBLIC_ENV: 'production' };
const create = (catalog = fixture(), extra = {}) => createExistingSeoHandler({ env, readShell: async () => shell, loadCatalog: async () => catalog, ...extra });
const req = path => new Request('https://verybad.agency' + path);

test('all five request-time heads use exact published metadata and unchanged app bodies', async () => {
  const handler = create();
  for (const [path, p] of Object.entries(pages)) {
    const response = await handler(req(path)), html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(html.includes(p.title.replaceAll('&', '&amp;').replaceAll("'", '&#39;')));
    assert.ok(html.includes(`href="https://verybad.agency${path}"`));
    assert.equal((html.match(/<title\b/g) || []).length, 1);
    assert.equal((html.match(/id="vba-organization"/g) || []).length, 1);
    assert.equal((html.match(/id="vba-faq"/g) || []).length, path === '/' ? 1 : 0);
    assert.equal(html.slice(html.indexOf('<body>')), shell.slice(shell.indexOf('<body>')));
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.ok(!html.includes('hreflang'));
    assert.ok(!html.includes('STALE'));
  }
});

test('drafts are absent; fresh published SEO revisions and noindex are reflected immediately', async () => {
  const catalog = fixture(), handler = create(catalog);
  const before = await (await handler(req('/api/site-seo?path=/about'))).json();
  catalog.publications[1].snapshot.content.seo = { title: 'DEV TEST published update', description: 'DEV TEST new metadata', noindex: true };
  catalog.publications[1].revision_id = id(99);
  const response = await handler(req('/api/site-seo?path=/about')), after = await response.json();
  assert.notEqual(before.revisionId, after.revisionId);
  assert.equal(after.title, 'DEV TEST published update');
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  catalog.publications.splice(1, 1);
  assert.ok((await (await handler(req('/about'))).text()).includes(pages['/about'].title));
});

test('missing, invalid, and unavailable SEO use built-in metadata with redacted diagnostics', async () => {
  const events = [], catalog = fixture();
  catalog.publications[1].snapshot.content.seo.noindex = 'false';
  for (const handler of [create(catalog, { log: e => events.push(e) }), create(fixture(), { log: e => events.push(e), loadCatalog: async () => { throw Error('SECRET upstream failure'); } })]) {
    const response = await handler(req('/about')), html = await response.text();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('X-Robots-Tag'), null);
    assert.ok(html.includes(pages['/about'].title));
    assert.ok(html.includes('index, follow') && !html.includes('noindex'));
    assert.ok(!html.includes('id="vba-published-seo"'));
    assert.equal((await handler(req('/api/site-seo?path=/about'))).status, 503);
    assert.equal(html.slice(html.indexOf('<body>')), shell.slice(shell.indexOf('<body>')));
  }
  assert.ok(!JSON.stringify(events).includes('SECRET'));
  assert.ok(events.every(event => Object.keys(event).join(',') === 'code,path'));
});

test('a hanging CMS does not hold up the page', async () => {
  const handler = create(fixture(), { loadCatalog: () => new Promise(() => {}), seoTimeout: 20 });
  const response = await handler(req('/works'));
  assert.equal(response.status, 200);
  assert.ok((await response.text()).includes('Our Work | Very Bad Agency'));
});

test('preview stays noindex, unknown routes fail, HEAD is empty, writes are rejected', async () => {
  const handler = create(fixture(), { local: true });
  assert.equal((await handler(req('/'))).headers.get('X-Robots-Tag'), 'noindex, nofollow');
  const offline = create(fixture(), { local: true, loadCatalog: async () => { throw Error('offline'); } });
  assert.equal((await offline(req('/'))).headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal((await handler(req('/api/site-seo?path=/ka/about'))).status, 404);
  assert.equal((await handler(req('/api/site-seo'))).status, 404);
  assert.equal((await handler(new Request('https://verybad.agency/about', { method: 'POST' }))).status, 405);
  assert.equal(await (await handler(new Request('https://verybad.agency/about', { method: 'HEAD' }))).text(), '');
});

test('approved social references use exact publication alt text and invalid media fail closed', () => {
  const catalog = fixture(), p = catalog.publications[0];
  p.snapshot.content.media = [{ id: id(55), role: 'social', alt: 'DEV TEST localized image description' }];
  assert.equal(publishedSiteSeo(catalog, '/'), null);
  catalog.media.push({ id: id(55), path: `${id(66)}/${id(55)}.png`, approved: true, width: 1200, height: 630, mime_type: 'image/png' });
  const resolved = publishedSiteSeo(catalog, '/');
  assert.equal(resolved.social.alt, 'DEV TEST localized image description');
  assert.ok(renderSeoHead('/', true, resolved).includes(`/cms-media/${id(55)}`));
});

test('client navigation clears stale head immediately and ignores late responses; initial SSR is reused', async () => {
  const saved = { document: globalThis.document, window: globalThis.window, fetch: globalThis.fetch };
  let html = renderSeoHead('/', true, publishedSiteSeo(fixture(), '/'));
  const requests = [];
  globalThis.document = { documentElement: { dataset: { seoIndexable: 'true' } }, head: {
    querySelectorAll: () => [{ remove() { html = ''; } }], insertAdjacentHTML: (_position, value) => { html += value; },
  }, getElementById: name => {
    const match = html.match(new RegExp(`<script data-vba-seo id="${name}" type="application/json">(.*?)<\/script>`));
    return match ? { textContent: match[1] } : null;
  } };
  globalThis.window = { location: { origin: 'https://verybad.agency' } };
  globalThis.fetch = url => new Promise(resolve => requests.push({ url, resolve }));
  try {
    await applyPageSeo('/');
    assert.equal(requests.length, 0);
    const a = applyPageSeo('/about');
    assert.ok(html.includes(pages['/about'].title));
    assert.ok(!html.includes(pages['/'].title));
    const b = applyPageSeo('/contact');
    requests[1].resolve(Response.json(publishedSiteSeo(fixture(), '/contact')));
    await b;
    requests[0].resolve(Response.json(publishedSiteSeo(fixture(), '/about')));
    await a;
    assert.ok(html.includes("Contact Us | Very Bad Agency - Let&#39;s Work Together"));
    assert.ok(!html.includes(pages['/about'].title));
    assert.equal((html.match(/<title\b/g) || []).length, 1);
    assert.equal((html.match(/id="vba-organization"/g) || []).length, 1);
    await applyPageSeo('/missing');
    assert.ok(html.includes('404 - Page Not Found'));
    assert.ok(!html.includes('rel="canonical"'));
  } finally { Object.assign(globalThis, saved); }
});

test('development seed matches current metadata exactly and never overwrites later edits', () => {
  const seed = readFileSync('supabase/development/seed-existing-page-seo.sql', 'utf8');
  const rows = JSON.parse(seed.match(/\$data\$(\[[\s\S]*?\])\$data\$/)[1]);
  for (const [path, p] of Object.entries(pages)) {
    const row = rows.find(item => 'site-seo:' + item.key === existingPageKeys[path]);
    assert.equal(row.title, p.title); assert.equal(row.description, p.description);
  }
  assert.ok(seed.includes('continue; -- Never overwrite'));
  assert.ok(seed.includes('public.cms_write(save_key'));
  assert.ok(seed.includes('public.cms_write(publish_key'));
});

test('existing page effects cannot overwrite the published title after hydration', () => {
  for (const page of ['AboutPage', 'ServicesPage', 'WorksPage', 'ContactPage']) {
    assert.ok(!readFileSync(`src/app/pages/${page}.tsx`, 'utf8').includes('document.title'));
  }
});

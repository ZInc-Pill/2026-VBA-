import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const origin = 'https://verybad.agency';
const indexable = process.env.EXPECT_INDEXABLE === 'true';
const routes = ['/', '/about', '/services', '/works', '/contact'];
const read = file => readFileSync(file, 'utf8');
const htmlFor = route => read(`dist/${route === '/' ? 'index' : route.slice(1)}.html`);
const meta = (html, name) => html.match(new RegExp(`(?:name|property)="${name}" content="([^"]*)"`))?.[1];
const scripts = html => [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(match => JSON.parse(match[1]));

test('every existing route has complete, unique initial metadata', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const route of routes) {
    const html = htmlFor(route);
    const title = html.match(/<title[^>]*>(.*?)<\/title>/)?.[1];
    assert.ok(title);
    titles.add(title);
    descriptions.add(meta(html, 'description'));
    assert.equal((html.match(/<title\b/g) || []).length, 1);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
    assert.ok(html.includes(`rel="canonical" href="${origin}${route}"`));
    assert.equal(meta(html, 'robots'), indexable ? 'index, follow' : 'noindex, nofollow');
    assert.equal(meta(html, 'og:title'), title);
    assert.equal(meta(html, 'og:description'), meta(html, 'description'));
    assert.equal(meta(html, 'og:url'), `${origin}${route}`);
    assert.equal(meta(html, 'twitter:title'), title);
    assert.equal(meta(html, 'twitter:description'), meta(html, 'description'));
    assert.ok(meta(html, 'og:image').startsWith(`${origin}/`));
    assert.ok(!html.includes('hreflang'));
    assert.ok(!html.includes('localhost'));
  }
  assert.equal(titles.size, routes.length);
  assert.equal(descriptions.size, routes.length);
});

test('HTML shells preserve identical app bodies and script/style assets', () => {
  const home = htmlFor('/');
  const body = html => html.match(/<body>[\s\S]*<\/body>/)?.[0];
  const bundles = html => [...html.matchAll(/(?:src|href)="(\/assets\/[^"\s]+)"/g)].map(match => match[1]);
  for (const route of routes) {
    assert.equal(body(htmlFor(route)), body(home));
    assert.deepEqual(bundles(htmlFor(route)), bundles(home));
  }
});

test('organization schema is singular and uses a valid local logo; FAQ stays on home', () => {
  for (const route of routes) {
    const records = scripts(htmlFor(route));
    const organizations = records.filter(item => item['@type'] === 'Organization');
    assert.equal(organizations.length, 1);
    assert.equal(organizations[0]['@id'], `${origin}/#organization`);
    assert.equal(organizations[0].url, `${origin}/`);
    assert.equal(organizations[0].logo.url, `${origin}/icons/logo-180.png`);
    assert.equal(records.filter(item => item['@type'] === 'FAQPage').length, route === '/' ? 1 : 0);
    assert.ok(!htmlFor(route).includes('DesignAgency'));
  }
});

test('favicon and manifest references are present initially and have valid binary assets', () => {
  const manifest = JSON.parse(read('dist/manifest.json'));
  const ico = readFileSync('dist/icons/favicon.ico');
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  const png = readFileSync('dist/icons/logo-180.png');
  assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
  for (const icon of manifest.icons) assert.ok(existsSync(`dist${icon.src}`));
  for (const route of routes) {
    const html = htmlFor(route);
    assert.equal((html.match(/rel="icon"/g) || []).length, 1);
    assert.equal((html.match(/rel="manifest"/g) || []).length, 1);
    assert.ok(html.includes('href="/icons/favicon.ico"'));
    assert.ok(html.includes('href="/manifest.json"'));
  }
});

test('sitemap and robots list only current production routes', () => {
  const xml = read('dist/sitemap.xml');
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]), routes.map(route => `${origin}${route}`));
  assert.ok(!xml.includes('lastmod'));
  assert.ok(read('dist/robots.txt').includes(`Sitemap: ${origin}/sitemap.xml`));
});

test('preview builds have an indexing header; not-found shell is always noindex', () => {
  assert.equal(meta(read('dist/404.html'), 'robots'), 'noindex, nofollow');
  assert.ok(!read('dist/404.html').includes('rel="canonical"'));
  assert.equal(existsSync('dist/_headers'), !indexable);
  if (!indexable) assert.ok(read('dist/_headers').includes('X-Robots-Tag: noindex, nofollow'));
});

test('protected assets, navbar, typography, and animation remain identical to checkpoint', () => {
  const original = file => execFileSync('git', ['show', `74d593f0e175f8d1e23970a140ca6e5cd88114b8:Very Bad Agency/${file}`], { maxBuffer: 16 * 1024 * 1024 });
  const tracked = execFileSync('git', ['ls-files', 'assets', 'src/assets', 'src/styles', 'src/app/components/Navbar.tsx'], { encoding: 'utf8' }).trim().split('\n');
  for (const file of tracked) assert.deepEqual(readFileSync(file), original(file), file);
  const hero = read('src/app/components/HeroPageExperiment.tsx');
  const oldHero = original('src/app/components/HeroPageExperiment.tsx').toString('utf8')
    // Owner-approved fix: also load sections 07-10 when a visitor jumps past section 06.
    .replace("rootMargin: '200px'", "rootMargin: '100000px 0px 200px 0px'");
  assert.equal(hero.slice(hero.indexOf('const sections =')), oldHero.slice(oldHero.indexOf('const sections =')));
  assert.equal(hero.match(/<style>\{`([\s\S]*?)`\}<\/style>/)?.[1], oldHero.match(/<style>\{`([\s\S]*?)`\}<\/style>/)?.[1]);
  assert.equal(hero.match(/<link rel="preconnect"[\s\S]*?<style>/)?.[0], oldHero.match(/<link rel="preconnect"[\s\S]*?<style>/)?.[0]);
});

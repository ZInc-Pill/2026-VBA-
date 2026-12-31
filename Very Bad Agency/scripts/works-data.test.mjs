import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWorksCSV, fetchWorksData } from '../src/utils/fetchWorksData.ts';

const header = 'Title,Image_Source,Redirect_Link,Category,Description\r\n';
const row = (title, link = 'https://example.com/', image = 'https://example.com/a.webp') => `${title},${image},${link},Web,Text\r\n`;

test('quoted commas, escaped quotes and multiline descriptions stay in one project', () => {
  const works = parseWorksCSV(`${header}A,https://example.com/a.webp,https://example.com/,Web,"One, ""two""\nthree"\r\n${row('B')}`);
  assert.deepEqual(works.map(work => work.project_name), ['A', 'B']);
  assert.equal(works[0].description, 'One, "two"\nthree');
});
test('unsafe and malformed URLs never reach links or images', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,x', '/relative', 'not a url']) {
    const [work] = parseWorksCSV(header + `A,"${url}","${url}",Web,Text`);
    assert.equal(work.website_url, '');
    assert.equal(work.image_url, '');
  }
  assert.equal(parseWorksCSV(header + row('A', 'http://kamabar.ge/'))[0].website_url, 'http://kamabar.ge/');
});
test('GitHub blob images become raw URLs; empty rows are skipped; order is kept', () => {
  const works = parseWorksCSV(header + row('Z', undefined, 'https://github.com/o/r/blob/main/My%20pic.webp?raw=true') + ',,,,\r\n' + row('A'));
  assert.deepEqual(works.map(work => work.project_name), ['Z', 'A']);
  assert.equal(works[0].image_url, 'https://raw.githubusercontent.com/o/r/main/My%20pic.webp');
});
test('columns may be reordered, but a missing column is reported', () => {
  assert.equal(parseWorksCSV('Description,Category,Redirect_Link,Image_Source,Title\nD,C,https://example.com/,https://example.com/a.png,T')[0].project_name, 'T');
  assert.throws(() => parseWorksCSV('Title,Category\nA,B'), /Image_Source/);
});
test('failed requests return no projects and no fallback data', async t => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  assert.deepEqual(await fetchWorksData(), []);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyticsHandler } from '../server/analytics/report.mjs';

const origin = 'http://127.0.0.1:5173', owner = '00000000-0000-4000-8000-000000000001';
const env = {
  VITE_CMS_ENV: 'development', VITE_CMS_PROJECT_REF: 'a'.repeat(20), VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  CMS_ANALYTICS_OWNER_ID: owner, CMS_ANALYTICS_PROPERTY: '123', CMS_ANALYTICS_AUDIENCE: '//iam.googleapis.com/projects/1/x',
  CMS_ANALYTICS_SERVICE_ACCOUNT: 'reader@test-project.iam.gserviceaccount.com',
};
const request = (query = '', init = {}) => new Request(`${origin}/api/admin/analytics${query}`, { method: 'POST', headers: { Origin: origin, Authorization: 'Bearer aa.bb.cc' }, ...init });
function upstream(overrides = {}) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url: String(url), body: init.body && JSON.parse(init.body), headers: init.headers });
    const key = Object.keys(overrides).find(part => String(url).includes(part));
    if (key) return overrides[key]();
    if (url.includes('/auth/v1/user')) return Response.json({ id: owner });
    if (url.includes('cms_is_admin')) return Response.json(true);
    if (url.includes('sts.googleapis')) return Response.json({ access_token: 'FEDERATED_SECRET' });
    if (url.includes('iamcredentials')) return Response.json({ accessToken: 'READER_SECRET' });
    return Response.json({ reports: JSON.parse(init.body).requests.map(item => ({
      dimensionHeaders: item.dimensions, metricHeaders: item.metrics, rowCount: 60,
      rows: [{ dimensionValues: item.dimensions?.map(() => ({ value: 'x' })), metricValues: item.metrics.map(() => ({ value: '2' })) }],
    })) });
  };
  return { calls, handler: createAnalyticsHandler({ env, origins: [origin], fetcher }) };
}

test('an owner report has every section, stays read-only and leaks no token', async () => {
  const { calls, handler } = upstream();
  const response = await handler(request('?days=90&page=2'));
  const text = await response.text(), body = JSON.parse(text);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.ok(!/SECRET|aa\.bb\.cc/.test(text));
  assert.equal(body.summary.sessions, 2);
  for (const key of ['daily', 'channels', 'countries', 'events']) assert.equal(body[key].length, 1);
  assert.deepEqual([body.pages.page, body.pages.pageCount], [2, 3]);
  assert.deepEqual(calls.find(call => call.url.includes('iamcredentials')).body.scope, ['https://www.googleapis.com/auth/analytics.readonly']);
  const batches = calls.filter(call => call.url.includes('analyticsdata'));
  assert.ok(batches.every(call => call.url.endsWith('/properties/123:batchRunReports') && call.body.requests.length <= 5));
  assert.equal(batches[0].body.requests[0].dateRanges[0].startDate, '90daysAgo');
  assert.equal(batches[1].body.requests[0].offset, '25');
});
test('bad methods, origins, credentials and parameters are refused before any upstream call', async () => {
  const { calls, handler } = upstream();
  const cases = [
    [405, new Request(`${origin}/api/admin/analytics`)],
    [403, request('', { headers: { Origin: 'https://evil.example', Authorization: 'Bearer aa.bb.cc' } })],
    [403, request('', { headers: { Authorization: 'Bearer aa.bb.cc' } })],
    [401, request('', { headers: { Origin: origin } })],
    [400, request('?days=30')], [400, request('?page=0')], [400, request('?page=1.5')],
  ];
  for (const [status, item] of cases) assert.equal((await handler(item)).status, status);
  assert.equal(calls.length, 0);
});
test('other users, revoked administrators and expired sessions never reach Google', async () => {
  for (const [status, overrides] of [
    [403, { '/auth/v1/user': () => Response.json({ id: 'someone-else' }) }],
    [403, { cms_is_admin: () => Response.json(false) }],
    [401, { '/auth/v1/user': () => new Response('', { status: 401 }) }],
    [502, { '/auth/v1/user': () => new Response('', { status: 503 }) }],
  ]) {
    const { calls, handler } = upstream(overrides);
    assert.equal((await handler(request())).status, status);
    assert.ok(!calls.some(call => call.url.includes('google')));
  }
});
test('upstream errors and malformed reports fail without exposing their contents', async () => {
  for (const [part, make] of [
    ['sts.googleapis', () => new Response('PRIVATE detail', { status: 400 })],
    ['analyticsdata', () => Response.json({ reports: [] })],
    ['analyticsdata', () => { throw new Error('PRIVATE detail'); }],
  ]) {
    const response = await upstream({ [part]: make }).handler(request());
    assert.equal(response.status, 502);
    assert.ok(!(await response.text()).includes('PRIVATE'));
  }
});
test('missing configuration fails closed', async () => {
  const handler = createAnalyticsHandler({ env: {}, origins: [origin], fetcher: () => assert.fail('no request expected') });
  assert.equal((await handler(request())).status, 503);
});

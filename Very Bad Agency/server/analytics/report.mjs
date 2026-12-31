// Read-only GA4 reporting for the CMS admin. Google tokens stay in server memory
// and only the aggregate report below ever reaches the browser.
const PATH = '/api/admin/analytics';
const PAGE_SIZE = 25;
export const ranges = Object.freeze([7, 28, 90, 365]);
const summaryMetrics = ['activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'engagementRate', 'averageSessionDuration'];
const breakdowns = {
  daily: ['date', ['activeUsers', 'sessions', 'screenPageViews']],
  channels: ['sessionDefaultChannelGroup', ['sessions', 'activeUsers']],
  countries: ['country', ['activeUsers', 'sessions']],
  events: ['eventName', ['eventCount', 'activeUsers']],
};
const names = list => list.map(name => ({ name }));

function requests(days, page) {
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: 'yesterday' }];
  const table = ([dimension, metrics], limit, offset = 0) => ({
    dateRanges, dimensions: names([dimension]), metrics: names(metrics), limit: String(limit), offset: String(offset),
    // The second key makes ties deterministic, so pages of results never overlap.
    orderBys: dimension === 'date' ? [{ dimension: { dimensionName: 'date' } }]
      : [{ metric: { metricName: metrics[0] }, desc: true }, { dimension: { dimensionName: dimension } }],
  });
  return [
    { dateRanges, metrics: names(summaryMetrics), limit: '1' },
    table(breakdowns.daily, 366), table(breakdowns.channels, 25), table(breakdowns.countries, 25), table(breakdowns.events, 25),
  ].map(request => ({ ...request })).concat(table(['pagePath', ['screenPageViews', 'activeUsers']], PAGE_SIZE, (page - 1) * PAGE_SIZE));
}

function readTable(report, dimension, metrics) {
  const got = kind => (report?.[`${kind}Headers`] || []).map(item => item.name).join();
  if (got('dimension') !== (dimension || '') || got('metric') !== metrics.join()) throw new Error('Unexpected report shape');
  return (report.rows || []).map(row => {
    const values = row.metricValues.map(item => Number(item.value));
    if (values.length !== metrics.length || values.some(value => !Number.isFinite(value))) throw new Error('Unexpected report value');
    return { ...(dimension ? { label: String(row.dimensionValues[0].value) } : {}), ...Object.fromEntries(metrics.map((name, i) => [name, values[i]])) };
  });
}

export function analyticsConfig(env) {
  const config = {
    ref: env.VITE_CMS_PROJECT_REF, key: env.VITE_SUPABASE_PUBLISHABLE_KEY, ownerId: env.CMS_ANALYTICS_OWNER_ID,
    property: env.CMS_ANALYTICS_PROPERTY, audience: env.CMS_ANALYTICS_AUDIENCE, serviceAccount: env.CMS_ANALYTICS_SERVICE_ACCOUNT,
  };
  const valid = env.VITE_CMS_ENV === 'development' && /^[a-z0-9]{20}$/.test(config.ref || '') && config.key?.startsWith('sb_publishable_')
    && /^[0-9a-f-]{36}$/.test(config.ownerId || '') && /^\d+$/.test(config.property || '')
    && config.audience?.startsWith('//iam.googleapis.com/projects/') && /^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/.test(config.serviceAccount || '');
  return valid ? config : null;
}

export const ownsAnalyticsRoute = path => path === PATH;

export function createAnalyticsHandler({ env, origins, fetcher = fetch, timeout = 20000 }) {
  const config = analyticsConfig(env);
  return async request => {
    const reply = (status, value) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff' } });
    if (request.method !== 'POST') return reply(405, { error: 'POST required' });
    if (!origins.includes(request.headers.get('Origin'))) return reply(403, { error: 'Origin not allowed' });
    const authorization = request.headers.get('Authorization') || '';
    if (authorization.length > 16000 || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization)) return reply(401, { error: 'CMS sign-in required' });
    if (!config) return reply(503, { error: 'Analytics is not configured' });
    const params = new URL(request.url).searchParams;
    const days = Number(params.get('days') || 28), page = Number(params.get('page') || 1);
    if (!ranges.includes(days) || !Number.isInteger(page) || page < 1 || page > 1000) return reply(400, { error: 'Unsupported date range or page' });

    const signal = AbortSignal.timeout(timeout);
    let stage = 'cms-session';
    const call = async (url, init) => {
      const response = await fetcher(url, { ...init, signal, redirect: 'error' });
      if (!response.ok) throw Object.assign(new Error('Upstream rejected the request'), { status: response.status });
      return response.json();
    };
    const post = (url, body, headers) => call(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    const supabase = `https://${config.ref}.supabase.co`, cms = { apikey: config.key, Authorization: authorization };
    try {
      const user = await call(`${supabase}/auth/v1/user`, { headers: cms });
      if (user.id !== config.ownerId) return reply(403, { error: 'This account has no Analytics access' });
      stage = 'cms-administrator';
      if (await post(`${supabase}/rest/v1/rpc/cms_is_admin`, {}, cms) !== true) return reply(403, { error: 'CMS administrator access required' });
      stage = 'google-federation';
      const federated = await post('https://sts.googleapis.com/v1/token', {
        grantType: 'urn:ietf:params:oauth:grant-type:token-exchange', audience: config.audience,
        scope: 'https://www.googleapis.com/auth/cloud-platform', requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
        subjectToken: authorization.slice(7), subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt',
      });
      stage = 'service-account';
      const credential = await post(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${config.serviceAccount}:generateAccessToken`,
        { scope: ['https://www.googleapis.com/auth/analytics.readonly'], lifetime: '600s' }, { Authorization: `Bearer ${federated.access_token}` });
      stage = 'analytics-report';
      const all = requests(days, page), google = { Authorization: `Bearer ${credential.accessToken}` };
      // GA4 accepts at most five reports per batch.
      const batches = await Promise.all([all.slice(0, 5), all.slice(5)].map(batch =>
        post(`https://analyticsdata.googleapis.com/v1beta/properties/${config.property}:batchRunReports`, { requests: batch }, google)));
      const reports = batches.flatMap(batch => batch.reports || []);
      if (reports.length !== all.length) throw new Error('Incomplete report');
      const [summary, ...tables] = reports, pages = tables.pop();
      return reply(200, {
        days, checkedAt: new Date().toISOString(),
        summary: readTable(summary, '', summaryMetrics)[0] || null,
        ...Object.fromEntries(Object.entries(breakdowns).map(([key, [dimension, metrics]], i) => [key, readTable(tables[i], dimension, metrics)])),
        pages: { rows: readTable(pages, 'pagePath', ['screenPageViews', 'activeUsers']), page, pageCount: Math.max(1, Math.ceil((pages.rowCount || 0) / PAGE_SIZE)) },
      });
    } catch (error) {
      if (stage === 'cms-session' && error.status >= 400 && error.status < 500) return reply(401, { error: 'CMS session expired. Sign in again.' });
      // Fixed stage names only: never upstream bodies or tokens.
      return reply(signal.aborted ? 504 : 502, { error: signal.aborted ? 'Analytics timed out' : 'Analytics is unavailable', stage });
    }
  };
}

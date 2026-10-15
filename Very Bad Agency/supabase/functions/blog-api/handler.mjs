const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Caller JWT is forwarded to Postgres. No service-role key or elevated client.
export function createHandler({ url, key, projectRef, allowedOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'], fetcher = fetch }) {
  return async request => {
    const origin=request.headers.get('Origin');
    const cors=origin && allowedOrigins.includes(origin) ? {'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type, idempotency-key, x-client-info','Access-Control-Allow-Methods':'POST, PUT, OPTIONS'} : {};
    const reply = (status, value) => Response.json(value, { status, headers: { ...cors, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
    if(origin && !allowedOrigins.includes(origin)) return reply(403,{error:'Browser origin is not allowed'});
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
    if (!url || !key || !projectRef || new URL(url).hostname !== `${projectRef}.supabase.co`) return reply(503, { error: 'Development project configuration required' });
    const path = new URL(request.url).pathname.replace(/^\/functions\/v1/, '');
    const route = path.match(/^\/blog-api\/v1\/articles(?:\/([0-9a-f-]+)(\/publish)?)?$/i);
    if (!route) return reply(404, { error: 'Unknown API route' });
    const action = route[2] ? 'publish' : 'save';
    if (request.method !== (route[1] && !route[2] ? 'PUT' : 'POST')) return reply(405, { error: 'Method not allowed' });
    const authorization = request.headers.get('Authorization') || '';
    if (!/^Bearer \S+$/.test(authorization)) return reply(401, { error: 'User authentication required' });
    const headers = { apikey: key, Authorization: authorization, 'Content-Type': 'application/json' };
    try {
      const user = await fetcher(`${url}/auth/v1/user`, { headers });
      if (!user.ok) return reply(401, { error: 'Invalid or expired user token' });
      const admin = await fetcher(`${url}/rest/v1/rpc/cms_is_admin`, { method: 'POST', headers, body: '{}' });
      if (!admin.ok || await admin.json() !== true) return reply(403, { error: 'Administrator access required' });
      const requestKey = request.headers.get('Idempotency-Key') || '';
      if (!uuid.test(requestKey)) return reply(400, { error: 'A UUID Idempotency-Key is required' });
      // Bound streamed input, including clients that omit Content-Length.
      const reader = request.body?.getReader();
      if (!reader) return reply(400, { error: 'JSON body required' });
      const chunks = []; let size = 0;
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > 550000) { await reader.cancel(); return reply(413, { error: 'Request too large' }); }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size); let offset = 0;
      for (const part of chunks) { bytes.set(part, offset); offset += part.length; }
      let body;
      try { body = JSON.parse(new TextDecoder().decode(bytes)); } catch { return reply(400, { error: 'Invalid JSON' }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { error: 'JSON object required' });
      const entryId = route[1] || body.entry_id;
      if (!uuid.test(entryId || '') || !['en', 'ka'].includes(body.locale) || !Number.isInteger(body.expected_version) || body.expected_version < 0) return reply(400, { error: 'entry_id, locale and expected_version are required' });
      if (!route[1] && body.expected_version !== 0) return reply(400, { error: 'Create requires expected_version 0' });
      if (action === 'publish' && body.confirm_publish !== true) return reply(400, { error: 'Explicit confirm_publish is required' });
      const payload = { action, kind: 'article', entry_id: entryId, locale: body.locale, expected_version: body.expected_version,
        ...(action === 'save' ? { slug: body.slug, content: body.content, sort_order: 0 } : {}) };
      const response = await fetcher(`${url}/rest/v1/rpc/cms_write`, { method: 'POST', headers, body: JSON.stringify({ p_request_key: requestKey, p_request: payload }) });
      const data = await response.json();
      if (!response.ok) {
        const status = ['23505', '40001'].includes(data.code) ? 409 : data.code === '42501' ? 403 : 422;
        return reply(status, { error: data.message || 'Content validation failed' });
      }
      return reply(200, data);
    } catch { return reply(503, { error: 'CMS temporarily unavailable; retry with the same idempotency key' }); }
  };
}

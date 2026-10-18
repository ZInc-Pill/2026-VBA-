// Server-only integration boundary. No provider, credentials, HTTP endpoint, or worker is enabled.
import { normalizeContent, validateContent } from '../../supabase/functions/_shared/content-contract.mjs';

export const AI_CONTRACT_VERSION = 1;
export const AI_OPERATIONS = ['outline', 'draft', 'rewrite', 'translate', 'seo'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const locales = ['en', 'ka'];
const fail = (code) => { const error = new Error(code); error.code = code; throw error; };
const clone = value => structuredClone(value);
const keys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(k => allowed.includes(k));

export function validateAiRequest(request) {
  if (!keys(request, ['contract_version','request_id','operation','source','target_locale','target_version','target_slug','topic','brief','audience','sources','section_index']) ||
      request.contract_version !== AI_CONTRACT_VERSION || !uuid.test(request.request_id) || !AI_OPERATIONS.includes(request.operation)) fail('invalid_request');
  const s = request.source;
  if (!keys(s, ['entry_id','locale','revision_id','version']) || !uuid.test(s.entry_id) || !uuid.test(s.revision_id) || !locales.includes(s.locale) || !Number.isSafeInteger(s.version) || s.version < 1) fail('invalid_source');
  if (!locales.includes(request.target_locale) || !Number.isSafeInteger(request.target_version) || request.target_version < 0 || !/^[a-z0-9ა-ჰ]+(-[a-z0-9ა-ჰ]+)*$/.test(request.target_slug || '')) fail('invalid_target');
  if (request.operation !== 'translate' && (request.target_locale !== s.locale || request.target_version !== s.version)) fail('invalid_target');
  for (const field of ['topic','brief','audience']) if (typeof request[field] !== 'string' || request[field].length > 12000) fail('invalid_brief');
  if (!request.topic.trim() && !request.brief.trim()) fail('empty_brief');
  if (!Array.isArray(request.sources) || request.sources.length > 20) fail('invalid_sources');
  const ids = new Set();
  for (const source of request.sources) {
    if (!keys(source, ['id','label','url','excerpt']) || !/^[a-z0-9_-]{1,64}$/i.test(source.id) || ids.has(source.id) || typeof source.label !== 'string' || !source.label.trim() || source.label.length > 300 || typeof source.excerpt !== 'string' || source.excerpt.length > 20000) fail('invalid_sources');
    let url;
    try { url = new URL(source.url); } catch { fail('invalid_sources'); }
    if (url.protocol !== 'https:' || url.username || url.password) fail('invalid_sources');
    ids.add(source.id);
  }
  if (request.operation === 'rewrite' && (!Number.isSafeInteger(request.section_index) || request.section_index < 0)) fail('invalid_section');
  if (JSON.stringify(request).length > 120000) fail('request_too_large');
  return request;
}

// Output URLs cannot invent citations: a provider can reference only supplied source IDs.
export function makeProposal(request, sourceContent, output) {
  validateAiRequest(request);
  if (validateContent(sourceContent,'article',{publishing:false}).length) fail('invalid_source');
  if (!keys(output, ['content','section','seo','outline','source_ids','verification_notes']) || JSON.stringify(output).length > 450000) fail('invalid_output');
  if (!Array.isArray(output.source_ids) || !Array.isArray(output.verification_notes) || output.verification_notes.length > 100 || output.verification_notes.some(n => typeof n !== 'string' || !n.trim() || n.length > 1000)) fail('invalid_evidence');
  const sourceIds = new Set(request.sources.map(s => s.id));
  if (output.source_ids.some(id => typeof id !== 'string' || !sourceIds.has(id)) || new Set(output.source_ids).size !== output.source_ids.length) fail('unrecognized_source');
  let content = clone(sourceContent);
  let outline;
  const allowedPayload = request.operation === 'outline' ? 'outline' : request.operation === 'seo' ? 'seo' : request.operation === 'rewrite' ? 'section' : 'content';
  if (['content','section','seo','outline'].some(key => key !== allowedPayload && Object.hasOwn(output,key))) fail('invalid_output');
  if (request.operation === 'outline') {
    if (!Array.isArray(output.outline) || !output.outline.length || output.outline.length > 30 || output.outline.some(x => typeof x !== 'string' || !x.trim() || x.length > 500)) fail('invalid_outline');
    outline = clone(output.outline);
  } else if (request.operation === 'seo') {
    if (!keys(output.seo,['title','description']) || typeof output.seo.title !== 'string' || !output.seo.title.trim() || typeof output.seo.description !== 'string' || !output.seo.description.trim()) fail('invalid_seo');
    content.seo = {...content.seo, ...output.seo};
  } else if (request.operation === 'rewrite') {
    if (!content.body.content?.[request.section_index] || !output.section) fail('invalid_section');
    content.body.content[request.section_index] = clone(output.section);
  } else {
    content = clone(output.content);
    if (!content) fail('invalid_output');
    // References must already be selected by the editor; the provider cannot attach arbitrary records/media.
    const references = (items, field) => new Set(items.map(item => `${item.id}:${item[field]}`));
    const oldMedia = references(sourceContent.media,'role'), oldLinks = references(sourceContent.links,'relation');
    if (!Array.isArray(content.media) || !Array.isArray(content.links) || content.media.some(m => !oldMedia.has(`${m.id}:${m.role}`)) || content.links.some(l => !oldLinks.has(`${l.id}:${l.relation}`))) fail('unrecognized_reference');
    content.data = clone(sourceContent.data);
  }
  if (!outline) {
    // Indexing is an editorial decision; suggestions never enable it.
    content.seo = {...content.seo, noindex: sourceContent.seo.noindex};
    if (['draft','translate'].includes(request.operation)) content.sources = request.sources.filter(s => output.source_ids.includes(s.id)).map(({label,url}) => ({label,url}));
    content = normalizeContent(content);
    if (validateContent(content,'article',{publishing:false}).length) fail('invalid_content');
  }
  return {
    contract_version: AI_CONTRACT_VERSION,
    id: request.request_id,
    operation: request.operation,
    source: clone(request.source),
    target: {entry_id:request.source.entry_id, locale:request.target_locale, expected_version:request.target_version, slug:request.target_slug},
    ...(outline ? {outline} : {content}),
    evidence: {source_ids:clone(output.source_ids), verification_notes:clone(output.verification_notes), human_review_required:true},
    status:'proposed',
  };
}

/**
 * Future adapter contract:
 * authorize(principal) verifies server credentials and returns {id, canPropose}.
 * jobs.claim atomically enforces (actor, request_id, exact payload), daily quota,
 * one active lease, max 3 attempts, and returns new/retry/cached with a private job.
 * jobs.source loads a private snapshot and verifies source + target versions.
 * jobs.finish stores proposed or failed; it MUST NOT publish or log private payloads.
 * A durable implementation and selected provider are required before any endpoint is enabled.
 */
export function createAiBoundary({enabled=false, authorize, jobs, provider, timeoutMs=30000}) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000) fail('invalid_timeout');
  return async function propose(principal, request) {
    if (!enabled) fail('ai_not_configured');
    const actor = await authorize(principal);
    if (!actor?.id || actor.canPropose !== true) fail('forbidden');
    validateAiRequest(request);
    if (!provider || !jobs) fail('ai_not_configured');
    const job = await jobs.claim(actor.id, clone(request), {maxAttempts:3,maxConcurrent:1,maxDailyJobs:20});
    if (job.state === 'cached') return job.proposal;
    if (!['new','retry'].includes(job.state)) fail('job_conflict');
    const abort = new AbortController();
    let timer;
    try {
      const source = await jobs.source(actor.id, request.source, request.target_locale, request.target_version);
      const output = await Promise.race([
        provider.propose({request:clone(request), source:clone(source), signal:abort.signal}),
        new Promise((_,reject) => { timer=setTimeout(() => { abort.abort(); reject(Object.assign(new Error('provider_timeout'),{code:'provider_timeout'})); },timeoutMs); }),
      ]);
      const proposal = makeProposal(request,source,output);
      await jobs.finish(job.id,{state:'proposed',proposal});
      return proposal;
    } catch (error) {
      // Never persist provider error text, credentials, prompt excerpts, or private article bodies in logs.
      const allowed = new Set(['provider_timeout','invalid_output','invalid_evidence','unrecognized_source','invalid_outline','invalid_seo','invalid_section','invalid_content','unrecognized_reference','revision_conflict']);
      const code = allowed.has(error?.code) ? error.code : 'provider_failed';
      await jobs.finish(job.id,{state:'failed',code,retryable:code==='provider_timeout'||code==='provider_failed'});
      fail(code);
    } finally { clearTimeout(timer); }
  };
}

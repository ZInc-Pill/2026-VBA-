import { normalizeContent, validateContent, validateSeo } from '../_shared/content-contract.mjs';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const tokenPattern=/^vba_dev_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[0-9a-f]{64}$/;

// Human caller JWTs are forwarded unchanged. Automation uses only the narrow token RPC;
// it never receives a service role client and cannot impersonate a human user.
export function createHandler({ url, key, projectRef, mode='human', allowedOrigins=['http://127.0.0.1:5173','http://localhost:5173'], fetcher=fetch, logger=console.error }) {
  return async request => {
    const origin=request.headers.get('Origin'), automation=mode==='automation';
    const cors=!automation && origin && allowedOrigins.includes(origin) ? {'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type, idempotency-key, x-client-info','Access-Control-Allow-Methods':'POST, PUT, OPTIONS'} : {};
    const reply=(status,value)=>Response.json(value,{status,headers:{...cors,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
    if(origin && (automation || !allowedOrigins.includes(origin))) return reply(403,{error:'Browser origin is not allowed'});
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
    try { if(!url || !key || !projectRef || new URL(url).origin!==`https://${projectRef}.supabase.co`) return reply(503,{error:'Development project configuration required'}); }
    catch { return reply(503,{error:'Development project configuration required'}); }
    const prefix=automation?'automation-api':'blog-api';
    const path=new URL(request.url).pathname.replace(/^\/functions\/v1/,'');
    const route=path.match(new RegExp(`^/${prefix}/v1/articles(?:/([0-9a-f-]+)(/publish)?)?$`,'i'));
    const seoRoute=path.match(new RegExp(`^/${prefix}/v1/seo/([0-9a-f-]+)$`,'i'));
    if(!route && !seoRoute) return reply(404,{error:'Unknown API route'});
    const action=seoRoute?'save_seo':route[2]?'publish':'save';
    if(request.method!==(seoRoute || (route[1] && !route[2])?'PUT':'POST')) return reply(405,{error:'Method not allowed'});
    const authorization=request.headers.get('Authorization') || '';
    if(!/^Bearer \S+$/.test(authorization)) return reply(401,{error:automation?'Automation authentication required':'User authentication required'});
    const token=authorization.slice(7);
    if(automation && !tokenPattern.test(token)) return reply(401,{error:'Invalid automation credential'});
    const headers={apikey:key,...(!automation?{Authorization:authorization}:{}),'Content-Type':'application/json'};
    const signal=AbortSignal.timeout(10000); let stage='authentication';
    try {
      if(!automation) {
        const user=await fetcher(`${url}/auth/v1/user`,{headers,signal});
        if(!user.ok) return reply(user.status>=500?503:401,{error:user.status>=500?'CMS temporarily unavailable':'Invalid or expired user token'});
        const admin=await fetcher(`${url}/rest/v1/rpc/cms_is_admin`,{method:'POST',headers,body:'{}',signal});
        if(!admin.ok) return reply(admin.status>=500?503:403,{error:admin.status>=500?'CMS temporarily unavailable':'Administrator access required'});
        if(await admin.json()!==true) return reply(403,{error:'Administrator access required'});
      }
      const requestKey=request.headers.get('Idempotency-Key') || '';
      if(!uuid.test(requestKey)) return reply(400,{error:'A UUID Idempotency-Key is required'});
      stage='request-validation';
      const reader=request.body?.getReader();
      if(!reader) return reply(400,{error:'JSON body required'});
      const readChunk=()=>new Promise((resolve,reject)=>{
        const aborted=()=>{void reader.cancel().catch(()=>{});reject(new Error('Request deadline exceeded'));};
        if(signal.aborted){aborted();return;}
        signal.addEventListener('abort',aborted,{once:true});
        reader.read().then(value=>{signal.removeEventListener('abort',aborted);resolve(value);},error=>{signal.removeEventListener('abort',aborted);reject(error);});
      });
      const chunks=[]; let size=0;
      while(true) {
        const {value,done}=await readChunk(); if(done) break;
        size+=value.byteLength;
        if(size>550000) {await reader.cancel();return reply(413,{error:'Request too large'});}
        chunks.push(value);
      }
      const bytes=new Uint8Array(size); let offset=0;
      for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
      let body; try {body=JSON.parse(new TextDecoder().decode(bytes));} catch {return reply(400,{error:'Invalid JSON'});}
      if(!body || typeof body!=='object' || Array.isArray(body)) return reply(400,{error:'JSON object required'});
      const entryId=seoRoute?.[1] || route?.[1] || body.entry_id;
      if(!uuid.test(entryId || '') || !['en','ka'].includes(body.locale) || !Number.isInteger(body.expected_version) || body.expected_version<0) return reply(400,{error:'entry_id, locale and expected_version are required'});
      if(route && !route[1] && body.expected_version!==0) return reply(400,{error:'Create requires expected_version 0'});
      if(action==='publish' && body.confirm_publish!==true) return reply(400,{error:'Explicit confirm_publish is required'});
      let payload;
      if(action==='save_seo') {
        const allowed=['entry_id','locale','expected_version','seo','social_media'];
        if(Object.keys(body).some(k=>!allowed.includes(k))) return reply(400,{error:'Unsupported SEO request field'});
        const errors=validateSeo(body.seo);
        if(body.social_media!==undefined && (!Array.isArray(body.social_media) || body.social_media.length>1 || body.social_media.some(m=>!m || m.role!=='social' || !uuid.test(m.id) || typeof m.alt!=='string' || Object.keys(m).some(k=>!['id','role','alt'].includes(k))))) errors.push('Invalid social media reference');
        if(errors.length) return reply(422,{error:errors.join('; ')});
        payload={entry_id:entryId,locale:body.locale,expected_version:body.expected_version,seo:body.seo,...(body.social_media!==undefined?{social_media:body.social_media}:{}),...(automation?{action}: {})};
      } else {
        if(action==='save') {
          if(typeof body.slug!=='string' || !/^[a-z0-9ა-ჰ]+(-[a-z0-9ა-ჰ]+)*$/.test(body.slug)) return reply(422,{error:'Valid article slug required'});
          const errors=validateContent(body.content,'article');
          if(errors.length) return reply(422,{error:errors.join('; ')});
        }
        payload={action,kind:'article',entry_id:entryId,locale:body.locale,expected_version:body.expected_version,
          ...(action==='save'?{slug:body.slug,content:normalizeContent(body.content),sort_order:0}:{}),
          ...(automation && action==='publish'?{confirm_publish:true}:{})};
      }
      stage='database-write';
      const rpc=automation?'cms_automation_write':action==='save_seo'?'cms_save_seo':'cms_write';
      const response=await fetcher(`${url}/rest/v1/rpc/${rpc}`,{method:'POST',headers,signal,body:JSON.stringify({p_request_key:requestKey,p_request:payload,...(automation?{p_token:token}:{})})});
      const data=await response.json();
      if(!response.ok) {
        const status=response.status>=500 && !['40001'].includes(data.code)?503:['23505','40001'].includes(data.code)?409:data.code==='28000'?401:data.code==='42501'?403:422;
        const error=status===401?'Invalid or expired automation credential':status===403?'Access scope does not permit this operation':status===409?'Revision or idempotency conflict; reload and review before retrying':status===503?'CMS temporarily unavailable; retry with the same idempotency key':'Content validation failed; review the draft, references and publication requirements';
        if(status===503) logger(JSON.stringify({component:prefix,stage,code:'upstream-unavailable'}));
        return reply(status,{error});
      }
      // Never relay arbitrary database result fields, request bodies or credentials.
      return reply(200,Object.fromEntries(['entry_id','translation_id','version','revision_id','action'].filter(k=>k in data).map(k=>[k,data[k]])));
    } catch {
      logger(JSON.stringify({component:prefix,stage,code:signal.aborted?'timeout':'request-failed'}));
      return reply(503,{error:'CMS temporarily unavailable; retry with the same idempotency key'});
    }
  };
}

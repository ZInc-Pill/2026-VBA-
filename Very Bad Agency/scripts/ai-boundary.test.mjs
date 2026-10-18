import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createAiBoundary,makeProposal,validateAiRequest} from '../server/ai/proposals.mjs';
import {createCmsTestDb} from './helpers/cms-db.mjs';

const content = () => ({title:'DEV TEST fixture article',summary:'DEV TEST summary',introduction:'DEV TEST introduction',body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'DEV TEST fixture section.'}]}]},data:{},seo:{title:'DEV TEST SEO',description:'DEV TEST description',noindex:true},media:[],links:[]});
const request = (operation='seo') => ({contract_version:1,request_id:randomUUID(),operation,source:{entry_id:randomUUID(),locale:'en',version:1,revision_id:randomUUID()},target_locale:'en',target_version:1,target_slug:'dev-test-ai',topic:'DEV TEST only',brief:'Interface fixture; no model call.',audience:'Test runner',sources:[{id:'fixture',label:'DEV TEST supplied source',url:'https://example.com/fixture',excerpt:'DEV TEST supplied excerpt'}]});
const output = () => ({seo:{title:'DEV TEST proposed title',description:'DEV TEST proposed description'},source_ids:[],verification_notes:['DEV TEST claim requires human verification.']});

test('AI boundary defaults disabled and unauthorized callers cannot call providers',async()=>{
  let calls=0;
  const provider={propose:async()=>{calls++;return output();}};
  await assert.rejects(createAiBoundary({authorize:async()=>({id:'test',canPropose:true}),provider})('test',request()),/ai_not_configured/);
  await assert.rejects(createAiBoundary({enabled:true,authorize:async()=>({id:'test',canPropose:false}),provider})('test',request()),/forbidden/);
  assert.equal(calls,0);
});

test('AI output is an editable revision-bound proposal; only provided sources and valid editorial fields are accepted',()=>{
  const r=request(), original=content(), proposal=makeProposal(r,original,output());
  assert.equal(proposal.status,'proposed');assert.equal(proposal.evidence.human_review_required,true);
  assert.deepEqual(proposal.source,r.source);assert.equal(proposal.content.seo.title,'DEV TEST proposed title');
  assert.equal(proposal.content.seo.noindex,true);assert.deepEqual(proposal.content.body,original.body);
  assert.throws(()=>makeProposal(r,original,{...output(),source_ids:['invented']}),/unrecognized_source/);
  assert.throws(()=>makeProposal(r,original,{...output(),seo:{title:'X',description:'X',noindex:false}}),/invalid_seo/);
  assert.throws(()=>validateAiRequest({...r,sources:[{...r.sources[0],url:'http://127.0.0.1/private'}]}),/invalid_sources/);
  assert.throws(()=>makeProposal(r,original,{...output(),content:{}}),/invalid_output/);
  const rewrite={...request('rewrite'),section_index:0};
  const replacement={type:'paragraph',content:[{type:'text',text:'DEV TEST replacement'}]};
  const rewritten=makeProposal(rewrite,original,{section:replacement,source_ids:[],verification_notes:[]});
  assert.deepEqual(rewritten.content.body.content[0],replacement);
  assert.throws(()=>makeProposal({...rewrite,section_index:3},original,{section:replacement,source_ids:[],verification_notes:[]}),/invalid_section/);
  const translated=makeProposal({...request('translate'),target_locale:'ka',target_version:0,target_slug:'ტესტი'},original,{content:original,source_ids:['fixture'],verification_notes:[]});
  assert.equal(translated.target.locale,'ka');assert.equal(translated.content.sources[0].url,'https://example.com/fixture');
  const outline=makeProposal(request('outline'),original,{outline:['DEV TEST outline item'],source_ids:[],verification_notes:[]});
  assert.equal(outline.content,undefined);assert.equal(outline.outline.length,1);
});

test('provider adapter contract handles duplicate jobs, bounded failures, retries, and redacted errors',async()=>{
  const jobs=new Map(), states=[];let calls=0;
  const store={
    async claim(actor,r,limits){
      assert.deepEqual(limits,{maxAttempts:3,maxConcurrent:1,maxDailyJobs:20});
      const previous=jobs.get(r.request_id), payload=JSON.stringify(r);
      if(previous){if(previous.payload!==payload)throw new Error('idempotency_conflict');if(previous.proposal)return{...previous,state:'cached'};if(previous.attempts>=limits.maxAttempts)throw new Error('retry_limit');if(previous.state==='running')throw new Error('job_conflict');previous.attempts++;previous.state='running';return {...previous,state:'retry'};}
      const job={id:r.request_id,payload,attempts:1,state:'running'};jobs.set(r.request_id,job);return {...job,state:'new'};
    },
    async source(){return content();},
    async finish(id,result){Object.assign(jobs.get(id),result);states.push(result);},
  };
  const common={enabled:true,authorize:async()=>({id:'fixture-admin',canPropose:true}),jobs:store};
  const boundary=createAiBoundary({...common,provider:{async propose(){calls++;return output();}}});
  const r=request();assert.deepEqual(await boundary('test',r),await boundary('test',r));assert.equal(calls,1);
  await assert.rejects(boundary('test',{...r,brief:'Different'}),/idempotency_conflict/);
  const failing=createAiBoundary({...common,provider:{async propose(){throw new Error('SECRET provider token and private prompt');}}});
  const failed=request();for(let i=0;i<3;i++)await assert.rejects(failing('test',failed),/provider_failed/);
  await assert.rejects(failing('test',failed),/retry_limit/);assert.equal(JSON.stringify(states).includes('SECRET'),false);
  const timeout=createAiBoundary({...common,timeoutMs:5,provider:{propose:()=>new Promise(()=>{})}});
  await assert.rejects(timeout('test',request()),/provider_timeout/);
});

test('private AI proposal acceptance uses the standard draft writer and rejects stale source/target revisions',async t=>{
  const {db,admin,stranger,as,write,base}=await createCmsTestDb();
  try {
    await as('authenticated',admin);
    const id=randomUUID(), save={action:'save',entry_id:id,kind:'article',locale:'en',slug:'dev-test-ai',expected_version:0,content:base('DEV TEST AI source')};
    const saved=await write(save);
    const req={...request(),source:{entry_id:id,locale:'en',revision_id:saved.revision_id,version:1}};
    const proposal=makeProposal(req,save.content,output()), key=randomUUID();
    const accept=(p,k=randomUUID())=>db.query('select public.cms_accept_ai_proposal($1,$2::jsonb) as result',[k,JSON.stringify(p)]).then(r=>r.rows[0].result);
    await t.test('anonymous and ordinary authenticated users cannot accept or inspect proposals',async()=>{
      await as('anon');await assert.rejects(accept(proposal),/permission denied/);await assert.rejects(db.query('select * from cms_ai_acceptances'),/permission denied/);
      await as('authenticated',stranger);await assert.rejects(accept(proposal),/Administrator access/);assert.equal((await db.query('select * from cms_ai_acceptances')).rows.length,0);
    });
    await as('authenticated',admin);
    const first=await accept(proposal,key), retry=await accept(proposal,key);
    assert.deepEqual(first,retry);assert.equal(first.version,2);assert.equal(first.action,'save');
    assert.equal((await db.query('select * from cms_publications where entry_id=$1',[id])).rows.length,0);
    await assert.rejects(accept({...proposal,content:{...proposal.content,title:'Changed retry'}},key),/already accepted/);
    await assert.rejects(accept({...proposal,id:randomUUID()}),/Source revision conflict/);
    const source2={...req.source,version:2,revision_id:first.revision_id};
    const en2=(await db.query('select content from cms_translations where entry_id=$1 and locale=$2',[id,'en'])).rows[0].content;
    const translation=makeProposal({...req,request_id:randomUUID(),operation:'translate',source:source2,target_locale:'ka',target_version:0,target_slug:'ტესტი'},en2,{content:en2,source_ids:[],verification_notes:[]});
    const ka=await accept(translation);assert.equal(ka.version,1);
    await assert.rejects(accept({...translation,id:randomUUID()}),/Revision conflict/);
    const seo=makeProposal({...req,request_id:randomUUID(),source:source2,target_version:2},en2,output());
    await assert.rejects(accept({...seo,content:{...seo.content,title:'Forbidden SEO content replacement'}}),/SEO proposal cannot change/);
    await assert.rejects(accept({...seo,content:{...seo.content,seo:{...seo.content.seo,noindex:false}}}),/cannot change indexing/);
  } finally {await db.close();}
});

import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Session } from '@supabase/supabase-js';
import { client, projectRef } from './client';
import { emptyContent, extraFields, kinds, normalizeContent, validateContent, type Content, type Entry, type Kind, type Locale, type Media, type Revision, type Snapshot, type Translation, type WriteRequest } from './model';
import { RichText } from './RichText';
import { Analytics } from './Analytics';
import { PasswordReset } from './PasswordReset';
import './styles.css';

// An emailed reset link lands here with one-time tokens in the fragment. Take them out of the address bar and history at once.
const arrivalLink = /[#&](type=recovery|error_code=)/.test(window.location.hash) ? window.location.href : '';
if (arrivalLink) window.history.replaceState(null, '', window.location.pathname);

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]); const [translations, setTranslations] = useState<Translation[]>([]);
  const [media, setMedia] = useState<Media[]>([]); const [urls, setUrls] = useState<Record<string,string>>({});
  const [kind, setKind] = useState<Kind>('article'); const [selected, setSelected] = useState<string>('');
  const [locale, setLocale] = useState<Locale>('en'); const [slug, setSlug] = useState('');
  const [content, setContent] = useState<Content>(emptyContent); const [order, setOrder] = useState(0);
  const [version, setVersion] = useState(0); const [dirty, setDirty] = useState(false); const [preview, setPreview] = useState(false);
  const [resetting, setResetting] = useState(!!arrivalLink);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [confirmation, setConfirmation] = useState('');
  const confirmResult = useRef<((answer: boolean) => void) | null>(null);
  const confirmAction = (question: string) => new Promise<boolean>(resolve => { confirmResult.current=resolve; setConfirmation(question); });
  const answerConfirmation = (answer: boolean) => { setConfirmation(''); confirmResult.current?.(answer); confirmResult.current=null; };
  const pending = useRef<{ fingerprint: string; key: string } | null>(null);
  const createdUrls = useRef<string[]>([]);
  const current = translations.find(t => t.entry_id === selected && t.locale === locale);
  const run = async (task: () => Promise<void>) => {
    setBusy(true); setMessage('');
    try { await task(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Operation failed'); }
    finally { setBusy(false); }
  };
  const load = async () => {
    const results = await Promise.all([
      client!.from('cms_entries').select('*').order('sort_order').order('id'),
      client!.from('cms_translations').select('*').order('updated_at', { ascending: false }),
      client!.from('cms_media').select('*').order('created_at', { ascending: false }),
    ]);
    for (const result of results) if (result.error) throw result.error;
    setEntries(results[0].data as Entry[]); setTranslations(results[1].data as Translation[]); setMedia(results[2].data as Media[]);
    return results[1].data as Translation[];
  };
  useEffect(() => {
    if (!client) { setChecking(false); return; }
    let active = true;
    const accept = async (next: Session | null) => {
      if (!active) return;
      setSession(next); setAuthorized(false); setChecking(!!next);
      if (!next) { setEntries([]); setTranslations([]); setMedia([]); setContent(emptyContent()); setSelected(''); return; }
      const { data, error } = await client!.rpc('cms_is_admin');
      if (!active) return;
      setChecking(false);
      if (error || data !== true) { setMessage(error ? 'CMS schema is unavailable or access was denied.' : 'This account has no administrator access.'); return; }
      setAuthorized(true);
      try { await load(); } catch (e) { setMessage((e as Error).message); }
    };
    client.auth.getSession().then(({ data }) => accept(data.session));
    // Avoid making Supabase calls inside the auth callback's lock.
    const { data } = client.auth.onAuthStateChange((_event, next) => { setTimeout(() => { void accept(next); }, 0); });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    let active = true;
    const nextUrls: string[] = [];
    if (authorized) Promise.all(media.map(async item => {
      const { data } = await client!.storage.from('cms-media').download(item.path);
      if (!data || !active) return null;
      const url = URL.createObjectURL(data); nextUrls.push(url); return [item.id,url];
    })).then(items => { if (active) { createdUrls.current = nextUrls; setUrls(Object.fromEntries(items.filter(Boolean) as string[][])); } });
    return () => { active = false; nextUrls.forEach(url => URL.revokeObjectURL(url)); };
  }, [media, authorized]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue=''; } };
    window.addEventListener('beforeunload',warn); return () => window.removeEventListener('beforeunload',warn);
  }, [dirty]);
  const history = async (id: string) => {
    const { data, error } = await client!.from('cms_revisions').select('*').eq('translation_id',id).order('version',{ascending:false});
    if (error) throw error; setRevisions(data as Revision[]);
  };
  const choose = async (id: string, lang = locale, type = kind) => {
    if (dirty && !await confirmAction('Discard unsaved changes?')) return;
    const row = translations.find(t => t.entry_id===id && t.locale===lang);
    setSelected(id); setKind(type); setLocale(lang); setContent(row?.content || emptyContent()); setSlug(row?.slug || '');
    setVersion(row?.version || 0); setOrder(entries.find(e=>e.id===id)?.sort_order || 0); setDirty(false); setPreview(false); setRevisions([]); pending.current=null;
    if (row) await history(row.id);
  };
  const edit = (patch: Partial<Content>) => { setContent(c=>({...c,...patch})); setDirty(true); };
  const write = async (action: WriteRequest['action']) => {
    if (action !== 'save' && dirty) throw new Error('Save the draft before changing publication status.');
    if(action!=='unpublish') {
      const errors=validateContent(content,kind,{publishing:action==='publish'});
      if(errors.length) throw new Error(errors.join('; '));
    }
    const payload: WriteRequest = { action,entry_id:selected,kind,locale,slug,sort_order:order,content:normalizeContent(content),expected_version:version };
    const fingerprint = JSON.stringify(payload);
    if (pending.current?.fingerprint!==fingerprint) pending.current={fingerprint,key:crypto.randomUUID()};
    const useApi=kind==='article' && action!=='unpublish';
    const path=action==='publish'?`/${selected}/publish`:version?`/${selected}`:'';
    const {data,error}=useApi
      ? await client!.functions.invoke(`blog-api/v1/articles${path}`,{method:action==='save'&&version?'PUT':'POST',headers:{'Idempotency-Key':pending.current.key},body:{...payload,confirm_publish:action==='publish'}})
      : await client!.rpc('cms_write',{p_request_key:pending.current.key,p_request:payload});
    if(error && 'context' in error && error.context instanceof Response) { const details=await error.context.json().catch(()=>null); throw new Error(details?.error || details?.message || error.message); }
    if(error) throw error;
    pending.current=null; setVersion(data.version); setDirty(false); await load(); await history(data.translation_id);
    setMessage(action==='save' ? 'Draft saved. Public snapshots are unchanged.' : action==='publish' ? 'Published to the development CMS. Existing website sections are not connected.' : 'Unpublished from the development CMS.');
  };
  const upload = async (file: File) => {
    if (file.size===0 || file.size>10485760) throw new Error('Choose an image between 1 byte and 10 MB.');
    const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
    const signature=Array.from(bytes.slice(0,8)).join(',');
    const detected=signature==='137,80,78,71,13,10,26,10' ? ['image/png','png'] : bytes[0]===255 && bytes[1]===216 && bytes[2]===255 ? ['image/jpeg','jpg'] : new TextDecoder().decode(bytes.slice(0,4))==='RIFF' && new TextDecoder().decode(bytes.slice(8,12))==='WEBP' ? ['image/webp','webp'] : null;
    if (!detected || detected[0]!==file.type) throw new Error('Only genuine PNG, JPEG or WebP images are accepted.');
    const bitmap=await createImageBitmap(file); if(bitmap.width>16000 || bitmap.height>16000) {bitmap.close(); throw new Error('Image dimensions exceed 16,000 pixels.');} const width=bitmap.width,height=bitmap.height; bitmap.close();
    const id=crypto.randomUUID(); const path=`${session!.user.id}/${id}.${detected[1]}`;
    const {error:rowError}=await client!.from('cms_media').insert({id,path,filename:file.name,mime_type:file.type,size_bytes:file.size,width,height});
    if(rowError) throw rowError;
    const {error}=await client!.storage.from('cms-media').upload(path,file,{contentType:file.type,upsert:false});
    if(error) throw new Error(`Upload failed; an unapproved media record remains for inspection: ${error.message}`);
    await load(); setMessage('Private upload saved. Review it before approving public access.');
  };
  const setLink = (relation: Content['links'][number]['relation'], ids: string[]) => edit({links:[...content.links.filter(l=>l.relation!==relation),...ids.map(id=>({id,relation}))]});
  const selectMedia = (role: 'hero'|'social', id: string) => edit({media:[...content.media.filter(m=>m.role!==role),...(id?[{id,role,alt:''}]:[])]});
  return <div className="cms-root">
    <header className="cms-header"><a href="/">Very Bad Agency</a><span>Development CMS</span>{session && <button disabled={busy} onClick={()=>run(async()=>{ if(dirty&&!await confirmAction('Discard unsaved changes and sign out?'))return; const {error}=await client!.auth.signOut(); if(error)throw error; setDirty(false); })}>Sign out</button>}</header>
    {confirmation && <div className="cms-overlay"><section role="dialog" aria-modal="true" aria-labelledby="cms-confirm-title" className="cms-panel"><h2 id="cms-confirm-title">Confirm development CMS action</h2><p>{confirmation}</p><div className="cms-actions"><button autoFocus onClick={()=>answerConfirmation(false)}>Cancel</button><button onClick={()=>answerConfirmation(true)}>Continue</button></div></section></div>}
    <p className="cms-notice">Development only · {projectRef || 'Project not configured'} · Public website content remains unchanged.</p>
    {message && <p role="status" className="cms-message">{message}</p>}
    {!client ? <section className="cms-panel"><h1>Connect the development CMS</h1><p>Set the browser-safe development variables in .env.local and rebuild. No database connection is configured.</p></section>
    : resetting ? <PasswordReset initialEmail={email} arrivalLink={arrivalLink} onClose={result=>{setResetting(false);setMessage(result);}}/>
    : checking ? <p>Checking administrator access…</p>
    : !session ? <form className="cms-login" onSubmit={e=>{e.preventDefault(); void run(async()=>{const {error}=await client!.auth.signInWithPassword({email,password});setPassword('');if(error)throw error;});}}>
      <h1>Administrator sign in</h1><p>Use an invited development administrator account.</p>
      <label>Email<input autoComplete="username" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label>Password<input autoComplete="current-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <button disabled={busy} type="submit">Sign in</button> <button disabled={busy} type="button" onClick={()=>{setMessage('');setResetting(true);}}>Forgot password?</button>
    </form> : !authorized ? <section className="cms-panel"><h1>Access unavailable</h1><p>An administrator must grant this account CMS access. Signing in alone does not grant editing permissions.</p></section>
    : <main className="cms-layout">
      <aside className="cms-sidebar"><button type="button" aria-pressed={showAnalytics} onClick={()=>setShowAnalytics(!showAnalytics)}>{showAnalytics?'Back to content':'Analytics'}</button>{!showAnalytics&&<><h1>Content</h1>
        <label>Content type<select value={kind} disabled={busy} onChange={e=>{const next=e.target.value as Kind;void run(()=>choose('',locale,next));}}>{kinds.map(k=><option key={k} value={k}>{k.replace('_',' ')}</option>)}</select></label>
        <button disabled={busy} onClick={()=>run(async()=>{await choose(crypto.randomUUID());})}>Create {kind.replace('_',' ')}</button>
        <ul>{entries.filter(e=>e.kind===kind).map(e=>{const rows=translations.filter(t=>t.entry_id===e.id);return <li key={e.id}><button disabled={busy} aria-current={selected===e.id?'true':undefined} onClick={()=>run(()=>choose(e.id))}>{rows.find(t=>t.locale===locale)?.content.title || rows[0]?.content.title || e.id}<small>{rows.map(t=>`${t.locale}: ${t.status}`).join(' · ')}</small></button></li>;})}</ul>
        <p>AI assistance is pending. Scheduling is not operational.</p></>}
      </aside>
      {showAnalytics && <Analytics/>}
      <section className="cms-panel" hidden={showAnalytics}>{!selected ? <p>Select or create a record. No live content has been imported.</p> : <>
        <div className="cms-actions"><h2>{kind.replace('_',' ')} · {current?.status || 'new draft'}</h2><label>Language<select value={locale} disabled={busy} onChange={e=>run(()=>choose(selected,e.target.value as Locale))}><option value="en">English</option><option value="ka">ქართული</option></select></label></div>
        <p className="cms-muted">Stable ID: {selected} · Draft revision {version}{dirty?' · Unsaved changes':''}</p>
        <fieldset disabled={busy}>
        <label>Title<input value={content.title} onChange={e=>edit({title:e.target.value})}/></label>
        <label>Slug<input value={slug} onChange={e=>{setSlug(e.target.value);setDirty(true);}} placeholder="lowercase-words"/></label>
        <label>Order<input type="number" step="1" value={order} onChange={e=>{setOrder(Number(e.target.value));setDirty(true);}}/></label>
        <label>{kind==='faq'?'Short answer':'Summary / description'}<textarea value={content.summary} onChange={e=>edit({summary:e.target.value})}/></label>
        {kind==='article' && <label>Introduction<textarea value={content.introduction} onChange={e=>edit({introduction:e.target.value})}/></label>}
        <label>Body / answer / biography</label><RichText value={content.body} onChange={body=>edit({body})} readOnly={busy} images={content.media.map(use=>({id:use.id,label:media.find(m=>m.id===use.id)?.filename||use.id}))}/>
        {kind==='article'&&<details><summary>Article options and sources</summary><label>Cover caption<input value={content.cover_caption||''} onChange={e=>edit({cover_caption:e.target.value})}/></label><label className="cms-checkbox"><input type="checkbox" checked={content.show_toc===true} onChange={e=>edit({show_toc:e.target.checked})}/>Show a table of contents from article headings</label>{(content.sources||[]).map((source,index)=><div key={index}><label>Source label<input value={source.label} onChange={e=>edit({sources:content.sources!.map((s,i)=>i===index?{...s,label:e.target.value}:s)})}/></label><label>Source HTTPS URL<input value={source.url} onChange={e=>edit({sources:content.sources!.map((s,i)=>i===index?{...s,url:e.target.value}:s)})}/></label><button type="button" onClick={()=>edit({sources:content.sources!.filter((_,i)=>i!==index)})}>Remove source</button></div>)}<button type="button" onClick={()=>edit({sources:[...(content.sources||[]),{label:'',url:'https://'}]})}>Add source</button></details>}
        {extraFields[kind].map(field=><label key={field}>{field.replaceAll('_',' ')}<input value={content.data[field] || ''} onChange={e=>edit({data:{...content.data,[field]:e.target.value}})}/></label>)}
        <details><summary>Relationships</summary>
        {(['author','category','related','case_study'] as const).filter(r=>r==='category'||(kind==='article'&&['author','related'].includes(r))||(kind==='work'&&r==='case_study')).map(relation=><label key={relation}>{relation.replace('_',' ')}<select multiple={relation==='category'||relation==='related'} value={relation==='category'||relation==='related'?content.links.filter(l=>l.relation===relation).map(l=>l.id):content.links.find(l=>l.relation===relation)?.id||''} onChange={e=>setLink(relation,Array.from(e.target.selectedOptions).map(o=>o.value).filter(Boolean))}>
          <option value="">None</option>{entries.filter(e=>e.kind===(relation==='related'?'article':relation)&&e.id!==selected).map(e=><option key={e.id} value={e.id}>{translations.find(t=>t.entry_id===e.id&&t.locale===locale)?.content.title || `${e.id} (translation missing)`}</option>)}</select></label>)}
        </details>
        <details open><summary>Images and localized descriptions</summary>
          {(['hero','social'] as const).map(role=>{const use=content.media.find(m=>m.role===role);return <div key={role}><label>{role==='hero'?'Main image / video poster':'Social image'}<select value={use?.id||''} onChange={e=>selectMedia(role,e.target.value)}><option value="">None</option>{media.map(m=><option key={m.id} value={m.id}>{m.filename} · {m.approved?'approved':'private'}</option>)}</select></label>{use&&<><label>{locale} alt text<input value={use.alt} onChange={e=>edit({media:content.media.map(m=>m===use?{...m,alt:e.target.value}:m)})}/></label>{urls[use.id]&&<img className="cms-image" src={urls[use.id]} alt={use.alt}/>}</>}</div>;})}
          <label>Upload a new image (PNG / JPEG / WebP, maximum 10 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void run(()=>upload(file));}}/></label>
          <p>Uploads stay private until approved. Do not upload the protected website PNG assets.</p>
          {kind==='article'&&<><label>Additional inline image media<select multiple value={content.media.filter(m=>m.role==='gallery').map(m=>m.id)} onChange={e=>{const ids=Array.from(e.target.selectedOptions).map(o=>o.value);edit({media:[...content.media.filter(m=>m.role!=='gallery'),...ids.map(id=>content.media.find(m=>m.id===id&&m.role==='gallery')||{id,role:'gallery' as const,alt:''})]});}}>{media.map(m=><option key={m.id} value={m.id}>{m.filename}</option>)}</select></label>{content.media.filter(m=>m.role==='gallery').map(use=><label key={use.id}>Inline image alt text · {media.find(m=>m.id===use.id)?.filename}<input value={use.alt} onChange={e=>edit({media:content.media.map(m=>m===use?{...m,alt:e.target.value}:m)})}/></label>)}</>}
          {media.filter(m=>content.media.some(use=>use.id===m.id)).map(m=><div className="cms-actions" key={m.id}><span>{m.filename}: {m.approved?'approved public media':'private'}</span><button type="button" onClick={()=>run(async()=>{if(!await confirmAction(m.approved?'Withdraw public access to this media?':'Approve public read access to this image?'))return;const {error}=await client!.rpc('cms_approve_media',{p_id:m.id,p_approved:!m.approved});if(error)throw error;await load();})}>{m.approved?'Withdraw approval':'Approve media'}</button></div>)}
        </details>
        <details open><summary>SEO · {locale}</summary><label>SEO title<input value={content.seo.title} onChange={e=>edit({seo:{...content.seo,title:e.target.value}})}/></label><label>SEO description<textarea value={content.seo.description} onChange={e=>edit({seo:{...content.seo,description:e.target.value}})}/></label><label className="cms-checkbox"><input type="checkbox" checked={content.seo.noindex} onChange={e=>edit({seo:{...content.seo,noindex:e.target.checked}})}/>Exclude this translation from indexing</label><p>New blog pages derive canonical URLs, language alternates and structured data from published content.</p></details>
        <div className="cms-actions"><button type="button" onClick={()=>run(()=>write('save'))}>Save draft</button><button type="button" onClick={()=>setPreview(!preview)}>Preview content</button><button type="button" disabled={!version||dirty} onClick={()=>run(async()=>{if(await confirmAction(`Publish this ${locale} revision to the development CMS?`))await write('publish');})}>Publish to development CMS</button><button type="button" disabled={current?.status!=='published'||dirty} onClick={()=>run(async()=>{if(await confirmAction('Unpublish this translation from the development CMS?'))await write('unpublish');})}>Unpublish</button></div>
        </fieldset>
        {preview&&<article className="cms-preview" lang={locale}><p>Private content preview · unsaved edits included · public page design is pending.</p><h1>{content.title}</h1><p>{content.introduction||content.summary}</p>{content.media.filter(m=>m.role==='hero').map(m=>urls[m.id]&&<img className="cms-image" key={m.id} src={urls[m.id]} alt={m.alt}/>)}<RichText key={`preview-${JSON.stringify(content.body)}`} value={content.body} readOnly/><p>SEO: {content.seo.title} — {content.seo.description}</p></article>}
        <details><summary>Revision history ({revisions.length})</summary><ul>{revisions.map(revision=><li key={revision.id}>Revision {revision.version} · {new Date(revision.created_at).toLocaleString()} <button disabled={busy} onClick={()=>run(async()=>{if(dirty&&!await confirmAction('Replace unsaved edits with this revision?'))return;const snap=revision.snapshot as Snapshot;setContent(snap.content);setSlug(snap.slug);setOrder(snap.sort_order);setDirty(true);setMessage('Revision loaded into the editor. Save to create a new draft revision.');})}>Load as draft</button></li>)}</ul></details>
      </>}</section>
    </main>}
  </div>;
}
createRoot(document.getElementById('admin-root')!).render(<App/>);

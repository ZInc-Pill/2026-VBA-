// Version 1 is also the interpretation of records saved before explicit versioning.
// Presentation, canonical URLs, languages and schema markup are deliberately not editable.
export const CONTENT_VERSION = 1;
export const kinds = ['page','service','team','faq','contact','work','case_study','article','author','category','video'];
export const extraFields = {
  page:['page_key','cta_label','cta_url'], service:['destination_url'], team:['role','profile_url'], faq:['page_key'],
  contact:['email','phone','address','destination_url'], work:['destination_url'], case_study:['outcomes'],
  article:[], author:['profile_url'], category:[], video:['collection_key','media_url','captions_url','transcript','duration_seconds'],
};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const object=value=>value!==null && typeof value==='object' && !Array.isArray(value);
const only=(value,keys)=>object(value) && Object.keys(value).every(key=>keys.includes(key));
export function safeContentUrl(value, internal=false) {
  if(typeof value!=='string' || /[\s\\]/.test(value)) return false;
  if(internal && /^\/[^/]/.test(value)) return true;
  try { const url=new URL(value); return url.protocol==='https:' && !!url.hostname && !url.username && !url.password; } catch { return false; }
}
export function validateSeo(seo,{publishing=false}={}) {
  const errors=[];
  if(!only(seo,['title','description','noindex']) || typeof seo.title!=='string' || typeof seo.description!=='string' || typeof seo.noindex!=='boolean') return ['Invalid SEO fields'];
  if(seo.title.length>200 || seo.description.length>500) errors.push('SEO title or description is too long');
  if(publishing && (!seo.title.trim() || !seo.description.trim())) errors.push('SEO title and description required');
  return errors;
}
export function validateContent(content, kind, {publishing=false}={}) {
  const errors=[];
  if(!kinds.includes(kind)) return ['Invalid content kind'];
  if(!only(content,['schema_version','title','summary','introduction','body','data','seo','media','links','cover_caption','show_toc','sources'])) return ['Invalid content fields'];
  if(content.schema_version!==undefined && content.schema_version!==CONTENT_VERSION) errors.push('Unsupported content schema version');
  if(new TextEncoder().encode(JSON.stringify(content)).length>500000) errors.push('Content is too large');
  for(const name of ['title','summary','introduction']) if(typeof content[name]!=='string') errors.push(`Text field required: ${name}`);
  if(typeof content.title==='string' && !content.title.trim()) errors.push('Title is required');
  if(!object(content.data)) errors.push('Invalid data fields');
  else for(const [name,value] of Object.entries(content.data)) {
    if(!extraFields[kind].includes(name) || typeof value!=='string') errors.push(`Unsupported data field: ${name}`);
    else if(name.endsWith('_url') && value && !safeContentUrl(value,name==='cta_url')) errors.push(`Invalid URL: ${name}`);
  }
  errors.push(...validateSeo(content.seo,{publishing}));
  if(!Array.isArray(content.media) || content.media.length>50) errors.push('Invalid media references');
  else {
    const seen=new Set();
    for(const m of content.media) {
      if(!only(m,['id','role','alt']) || !uuid.test(m.id) || !['hero','social','gallery'].includes(m.role) || typeof m.alt!=='string' || (publishing && !m.alt.trim())) errors.push('Invalid media reference or localized alt text');
      const key=`${m?.id}:${m?.role}`; if(seen.has(key)) errors.push('Duplicate media reference'); seen.add(key);
    }
  }
  if(!Array.isArray(content.links) || content.links.length>100) errors.push('Invalid content relationships');
  else {
    const seen=new Set();
    for(const link of content.links) {
      if(!only(link,['id','relation']) || !uuid.test(link.id) || !['author','category','related','case_study'].includes(link.relation)) errors.push('Invalid content relationship');
      const key=`${link?.id}:${link?.relation}`; if(seen.has(key)) errors.push('Duplicate content relationship'); seen.add(key);
    }
  }
  const editorial=['cover_caption','show_toc','sources'].some(key=>key in content);
  if(editorial && kind!=='article') errors.push('Editorial fields belong to articles');
  if(content.cover_caption!==undefined && typeof content.cover_caption!=='string') errors.push('Caption must be text');
  if(content.show_toc!==undefined && typeof content.show_toc!=='boolean') errors.push('Table of contents must be boolean');
  if(content.sources!==undefined && (!Array.isArray(content.sources) || content.sources.length>50 || content.sources.some(s=>!only(s,['label','url']) || typeof s.label!=='string' || !s.label.trim() || !safeContentUrl(s.url)))) errors.push('Invalid article sources');
  const media=Array.isArray(content.media)?content.media:[], links=Array.isArray(content.links)?content.links:[];
  let nodeCount=0, text='';
  const visit=(node,depth=0)=>{
    if(depth>30 || ++nodeCount>20000 || !only(node,['type','content','text','marks','attrs'])) return false;
    const typ=node.type, attrs=node.attrs;
    if(!['doc','paragraph','text','heading','bulletList','orderedList','listItem','blockquote','hardBreak','horizontalRule','image','table','tableRow','tableCell','tableHeader'].includes(typ)) return false;
    if(typ==='text') { if(typeof node.text!=='string') return false; text+=node.text; }
    if(attrs!==undefined) {
      if(!object(attrs)) return false;
      for(const [key,value] of Object.entries(attrs)) {
        if(typ==='heading' && key==='level' && [2,3].includes(value)) continue;
        if(typ==='orderedList' && key==='start' && Number.isInteger(value) && value>=0 && value<=9999) continue;
        if(typ==='image' && ((key==='mediaId' && uuid.test(value)) || (key==='caption' && typeof value==='string'))) continue;
        if(typ==='table' && key==='caption' && typeof value==='string') continue;
        return false;
      }
    }
    if(typ==='image' && (!uuid.test(attrs?.mediaId) || node.content!==undefined || !media.some(m=>m?.id===attrs.mediaId))) return false;
    if(node.marks!==undefined && (!Array.isArray(node.marks) || node.marks.some(mark=>{
      if(!only(mark,['type','attrs']) || !['bold','italic','strike','link'].includes(mark.type)) return true;
      if(mark.type!=='link') return mark.attrs!==undefined;
      return !only(mark.attrs,['href','target','rel','class']) || !safeContentUrl(mark.attrs.href,true) || (mark.attrs.class!==undefined && mark.attrs.class!==null);
    }))) return false;
    if(node.content!==undefined && (!Array.isArray(node.content) || !node.content.every(child=>visit(child,depth+1)))) return false;
    if(['table','tableRow','tableCell','tableHeader'].includes(typ)) {
      if(!node.content?.length) return false;
      const allowed=typ==='table'?['tableRow']:typ==='tableRow'?['tableCell','tableHeader']:['paragraph','bulletList','orderedList'];
      if(!node.content.every(child=>allowed.includes(child.type))) return false;
    }
    return true;
  };
  if(content.body?.type!=='doc' || !visit(content.body)) errors.push('Invalid rich-text document');
  if(publishing) {
    if(['article','case_study','page','service','faq','author'].includes(kind) && !text.trim()) errors.push('Body content required');
    if(kind==='article' && (typeof content.summary!=='string' || !content.summary.trim() || typeof content.introduction!=='string' || !content.introduction.trim())) errors.push('Article summary and introduction required');
    if(['article','work','video'].includes(kind) && !media.some(m=>m?.role==='hero')) errors.push('Hero image/poster is required');
    if(kind==='article' && !links.some(l=>l?.relation==='author')) errors.push('Author reference is required');
    if(kind==='work' && (!content.data?.destination_url || typeof content.summary!=='string' || !content.summary.trim())) errors.push('Work destination and description required');
    if(kind==='video' && (!content.data?.media_url || typeof content.summary!=='string' || !content.summary.trim())) errors.push('Video URL and description required');
    if(kind==='contact' && !['email','phone','address'].some(key=>typeof content.data?.[key]==='string' && content.data[key].trim())) errors.push('Contact details required');
  }
  return [...new Set(errors)];
}
export function normalizeContent(content) { return {...content,schema_version:CONTENT_VERSION}; }

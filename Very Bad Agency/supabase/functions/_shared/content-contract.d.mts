export const CONTENT_VERSION: 1;
export const kinds: readonly ['page','service','team','faq','contact','work','case_study','article','author','category','video'];
export type Kind = typeof kinds[number];
export type Locale = 'en' | 'ka';
export type DocumentNode = { type: string; text?: string; attrs?: Record<string, unknown>; content?: DocumentNode[]; marks?: { type: string; attrs?: Record<string, unknown> }[] };
export type Seo = {title:string; description:string; noindex:boolean};
export type Content = {
 schema_version?: 1; title:string; summary:string; introduction:string; body:DocumentNode;
 data:Record<string,string>; seo:Seo;
 media:{id:string; role:'hero'|'social'|'gallery'; alt:string}[];
 links:{id:string; relation:'author'|'category'|'related'|'case_study'}[];
 cover_caption?:string; show_toc?:boolean; sources?:{label:string;url:string}[];
};
export const extraFields: Record<Kind,string[]>;
export function validateSeo(seo:unknown, options?:{publishing?:boolean}):string[];
export function validateContent(content:unknown,kind:Kind,options?:{publishing?:boolean}):string[];
export function normalizeContent(content:Content):Content;
export function safeContentUrl(value:unknown,internal?:boolean):boolean;

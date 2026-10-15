export const kinds = ['page','service','team','faq','contact','work','case_study','article','author','category','video'] as const;
export type Kind = typeof kinds[number];
export type Locale = 'en' | 'ka';
export type DocumentNode = { type: string; text?: string; attrs?: Record<string, unknown>; content?: DocumentNode[]; marks?: { type: string; attrs?: Record<string, unknown> }[] };
export type Content = {
  title: string; summary: string; introduction: string; body: DocumentNode;
  data: Record<string, string>; seo: { title: string; description: string; noindex: boolean };
  media: { id: string; role: 'hero' | 'social' | 'gallery'; alt: string }[];
  links: { id: string; relation: 'author' | 'category' | 'related' | 'case_study' }[];
  cover_caption?: string; show_toc?: boolean; sources?: { label: string; url: string }[];
};
export type Translation = { id: string; entry_id: string; kind: Kind; locale: Locale; slug: string; version: number; status: 'draft' | 'published'; content: Content; updated_at: string };
export type Entry = { id: string; kind: Kind; sort_order: number };
export type Media = { id: string; path: string; filename: string; mime_type: string; size_bytes: number; approved: boolean; width?: number; height?: number };
export type Snapshot = { entry_id: string; kind: Kind; locale: Locale; slug: string; sort_order: number; content: Content };
export type Revision = { id: string; version: number; snapshot: Snapshot; created_at: string };
export type WriteRequest = Snapshot & { action: 'save' | 'publish' | 'unpublish'; expected_version: number };
export const emptyContent = (): Content => ({ title: '', summary: '', introduction: '', body: { type: 'doc', content: [{ type: 'paragraph' }] }, data: {}, seo: { title: '', description: '', noindex: true }, media: [], links: [] });
export const extraFields: Record<Kind, string[]> = {
  page: ['page_key','cta_label','cta_url'], service: ['destination_url'], team: ['role','profile_url'], faq: ['page_key'],
  contact: ['email','phone','address','destination_url'], work: ['destination_url'], case_study: ['outcomes'],
  article: [], author: ['profile_url'], category: [], video: ['collection_key','media_url','captions_url','transcript','duration_seconds'],
};

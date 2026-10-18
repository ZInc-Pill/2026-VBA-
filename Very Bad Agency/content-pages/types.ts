import type { Content, Locale, Snapshot, DocumentNode } from "../admin/model";
export type { Content, Locale, DocumentNode };
export type Publication = {
  entry_id: string;
  translation_id: string;
  revision_id: string;
  kind: Snapshot["kind"];
  locale: Locale;
  slug: string;
  snapshot: Snapshot;
  published_at: string;
  updated_at: string;
};
export type PublicMedia = {
  id: string;
  path: string;
  approved: boolean;
  mime_type: string;
  width: number | null;
  height: number | null;
};
export type Catalog = { publications: Publication[]; media: PublicMedia[] };
export type PublicRouteQuery = {
  route: 'blog' | 'article' | 'ai-video' | 'site-seo';
  locale: Locale;
  slug?: string;
  page?: number;
  category?: string;
};
export type RouteBundle = Catalog & {
  listing: {
    count: number;
    indexable_count: number;
    has_listing: boolean;
    categories: Category[];
    alternate_locales?: Locale[];
  } | null;
};
export type SitemapRecord = Pick<Publication, 'translation_id' | 'entry_id' | 'kind' | 'locale' | 'slug' | 'updated_at'> & {
  page_key: string | null;
  noindex: boolean;
};
export type Picture = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};
export type Author = {
  id: string;
  name: string;
  body: DocumentNode;
  url?: string;
};
export type Category = { id: string; slug: string; title: string };
export type Article = {
  id: string;
  locale: Locale;
  slug: string;
  url: string;
  title: string;
  summary: string;
  introduction: string;
  body: DocumentNode;
  authors: Author[];
  categories: Category[];
  publishedAt: string;
  updatedAt: string;
  cover?: Picture;
  social?: Picture;
  media: Record<string, Picture>;
  seo: Content["seo"];
  showToc: boolean;
  sources: { label: string; url: string }[];
  relatedIds: string[];
};
export type Video = {
  id: string;
  title: string;
  description: string;
  url: string;
  poster?: Picture;
  captions?: string;
  transcript?: string;
  categories: Category[];
  order: number;
};
export type LandingContent = {
  heading?: string;
  description?: string;
  hero?: Picture;
  cta?: { label: string; url: string };
  videos: Video[];
  faqs: { id: string; question: string; answer: DocumentNode }[];
  contact?: { heading: string; text: string };
  development: boolean;
};
export type PageMeta = {
  title: string;
  description: string;
  locale: Locale;
  canonical?: string;
  indexable: boolean;
  social?: Picture;
  alternates?: { locale: Locale; url: string }[];
  schema?: object[];
  article?: Article;
};

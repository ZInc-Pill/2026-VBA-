import type { Catalog } from '../../content-pages/types';
import { cmsConfig, fetchRoute, picture } from '../../content-pages/cms';
import { validateContent } from '../../supabase/functions/_shared/content-contract.mjs';
import { existingPageKeys, normalizePath, validSiteSeo, type PublishedSiteSeo } from './metadata';

// The public boundary accepts immutable publications only. Mutable translations never enter this adapter.
export function publishedSiteSeo(catalog: Catalog, pathname: string): PublishedSiteSeo | null {
  const path = normalizePath(pathname), key = existingPageKeys[path];
  if (!key) return null;
  const matches = catalog.publications.filter(p => p.kind === 'page' && p.locale === 'en'
    && p.snapshot?.content?.data?.page_key === key);
  if (matches.length !== 1) return null;
  const p = matches[0], c = p.snapshot.content;
  if (p.snapshot.entry_id !== p.entry_id || p.snapshot.locale !== 'en' || p.snapshot.kind !== 'page'
    || validateContent(c, 'page', { publishing: true }).length) return null;
  const socialUse = c.media.find(m => m.role === 'social');
  const social = picture(catalog, socialUse);
  if (socialUse && !social) return null;
  const result: PublishedSiteSeo = {
    path, title: c.seo.title, description: c.seo.description, noindex: c.seo.noindex,
    revisionId: p.revision_id, ...(social ? { social } : {}),
  };
  return validSiteSeo(result, path) ? result : null;
}

export async function loadSiteSeo(env: Record<string, string | undefined>, local = false, fetcher = fetch) {
  return fetchRoute(cmsConfig(env, local), { route: 'site-seo', locale: 'en' }, fetcher);
}

export function validatePublishedSiteSeoCatalog(catalog: Catalog) {
  return Object.keys(existingPageKeys).every(path => publishedSiteSeo(catalog, path) !== null);
}

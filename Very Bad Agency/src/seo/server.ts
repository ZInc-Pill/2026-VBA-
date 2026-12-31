import type { Catalog } from '../../content-pages/types';
import { existingPageKeys, normalizePath, renderSeoHead, type PublishedSiteSeo } from './metadata';
import { loadSiteSeo, publishedSiteSeo } from './published';

const headers = {
  'Cache-Control': 'no-store', 'CDN-Cache-Control': 'no-store', 'Netlify-CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
export function ownsExistingSeoRoute(path: string) {
  return path === '/api/site-seo' || Object.hasOwn(existingPageKeys, normalizePath(path));
}
export function injectPublishedSeo(html: string, path: string, indexable: boolean, seo: PublishedSiteSeo | null) {
  return html.replace(/data-seo-indexable="[^"]*"/, `data-seo-indexable="${indexable}"`)
    .replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/,
      `<!-- seo:start -->\n      ${renderSeoHead(path, indexable, seo)}\n      <!-- seo:end -->`);
}
export function createExistingSeoHandler(options: {
  env: Record<string, string | undefined>; local?: boolean;
  readShell: () => Promise<string>; loadCatalog?: () => Promise<Catalog>; fetcher?: typeof fetch; seoTimeout?: number;
  log?: (event: { code: string; path: string }) => void;
}) {
  const { env, local = false, readShell, loadCatalog, fetcher = fetch, seoTimeout = 3000 } = options;
  const allowIndexing = !local && env.CONTEXT === 'production' && env.CMS_PUBLIC_ENV === 'production';
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url), json = url.pathname === '/api/site-seo';
    const path = normalizePath(json ? url.searchParams.get('path') || '' : url.pathname);
    const reply = (body: string | null, status: number, indexable = false) => new Response(request.method === 'HEAD' ? null : body, {
      status, headers: { ...headers, 'Content-Type': json ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8',
        ...(!indexable ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}) },
    });
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
    if (!Object.hasOwn(existingPageKeys, path) || (json && !url.searchParams.has('path'))) return reply(json ? '{"error":"Unknown page"}' : null, 404);
    let seo: PublishedSiteSeo | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      // A hanging CMS must not hold up the page; the built-in metadata is ready.
      const catalog = await Promise.race([
        loadCatalog ? loadCatalog() : loadSiteSeo(env, local, fetcher),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), seoTimeout); }),
      ]);
      seo = publishedSiteSeo(catalog, path);
      if (!seo) options.log?.({ code: 'site_seo_publication_missing_or_invalid', path });
    } catch {
      // Log only fixed codes and a validated route: never upstream responses, tokens, URLs, or content.
      options.log?.({ code: 'site_seo_read_unavailable', path });
    } finally { clearTimeout(timer); }
    if (json) return reply(JSON.stringify(seo ?? { error: 'Published metadata unavailable' }), seo ? 200 : 503);
    try {
      const shell = await readShell();
      return reply(injectPublishedSeo(shell, path, allowIndexing, seo), 200, allowIndexing && !seo?.noindex);
    } catch {
      options.log?.({ code: 'site_seo_shell_unavailable', path });
      return reply('<!doctype html><html lang="en"><head><meta name="robots" content="noindex,nofollow"><title>Temporarily unavailable | Very Bad Agency</title></head><body></body></html>', 503);
    }
  };
}

import React from "react";
import type { Catalog, Locale, PageMeta, PublicRouteQuery, RouteBundle, SitemapRecord } from "./types";
import {
  articles,
  cmsConfig,
  fetchRoute,
  fetchSitemap,
  landingContent,
  pageRecord,
  picture,
  publicFetch,
  PublicCmsError,
} from "./cms";
import {
  absolute,
  articlePath,
  blogPath,
  listingPath,
  SLUG,
  UUID,
} from "./urls";
import { labels } from "./ui";
import { pages } from "../src/seo/metadata";
import { articleSchema, renderDocument, xmlEscape } from "./seo";
import { AiVideoPage } from "./ai-video/AiVideoPage";
import { BlogListingPage } from "./blog/BlogListingPage";
import { ArticlePage } from "./blog/ArticlePage";

export const PAGE_SIZE = 9;
type Options = {
  env: Record<string, string | undefined>;
  local?: boolean;
  loadCatalog?: () => Promise<Catalog>;
  fetcher?: typeof fetch;
  log?: (event: { event: string; route: string; locale: Locale; code: string; status?: number }) => void;
};
// Isolated fixture adapter for tests only. Production always uses the route RPC.
function fixtureRoute(catalog: Catalog, query: PublicRouteQuery): RouteBundle {
  const records = articles(catalog, query.locale);
  if (query.route === 'blog') {
    const categories = [...new Map(records.flatMap(a => a.categories).map(c => [c.id, c])).values()];
    const selected = query.category ? records.filter(a => a.categories.some(c => c.slug === query.category)) : records;
    const ids = selected.slice(((query.page || 1) - 1) * PAGE_SIZE, (query.page || 1) * PAGE_SIZE).map(a => a.id);
    return { ...catalog, publications: catalog.publications.filter(p => p.kind !== 'article' || (p.locale === query.locale && ids.includes(p.entry_id))),
      listing: { count: selected.length, indexable_count: records.filter(a => !a.seo.noindex).length,
        has_listing: query.locale === 'en' || !!pageRecord(catalog, 'blog', query.locale) || records.length > 0, categories,
        alternate_locales: (['en','ka'] as const).filter(locale => pageRecord(catalog,'blog',locale)?.snapshot.content.seo.noindex === false && articles(catalog,locale).some(a=>!a.seo.noindex)) } };
  }
  return {...catalog, listing: null};
}
export function ownsContentRoute(path: string) {
  return (
    /^\/(?:ka\/)?(?:blog(?:\/|$)|ai-video\/?$)/.test(path) ||
    path === "/sitemap.xml" ||
    path.startsWith("/cms-media/")
  );
}
export function createContentHandler({
  env,
  local = false,
  loadCatalog,
  fetcher = fetch,
  log = event => console.error(JSON.stringify(event)),
}: Options) {
  const allowIndexing =
    !local &&
    env.CONTEXT === "production" &&
    env.CMS_PUBLIC_ENV === "production";
  const headers = {
    "Cache-Control": "no-store",
    "CDN-Cache-Control": "no-store",
    "Netlify-CDN-Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  return async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url),
      locale: Locale = url.pathname.startsWith("/ka/") ? "ka" : "en";
    const text = labels(locale);
    const html = (status: number, meta: PageMeta, body: React.ReactNode) =>
      new Response(
        request.method === "HEAD" ? null : renderDocument(meta, body),
        {
          status,
          headers: {
            ...headers,
            "Content-Type": "text/html; charset=utf-8",
            ...(!meta.indexable ? { "X-Robots-Tag": "noindex, follow" } : {}),
          },
        },
      );
    const missing = () =>
      html(
        404,
        {
          title: `404 · ${text.missing} | Very Bad Agency`,
          description: text.missing,
          locale,
          indexable: false,
        },
        <section className="cp-section">
          <h1>{text.missing}</h1>
          <a href={blogPath(locale)}>{text.blog}</a>
        </section>,
      );
    if (!["GET", "HEAD"].includes(request.method))
      return new Response(null, {
        status: 405,
        headers: { ...headers, Allow: "GET, HEAD" },
      });
    if (!ownsContentRoute(url.pathname)) return missing();
    try {
      if (url.pathname.startsWith("/cms-media/")) {
        const id = url.pathname.slice("/cms-media/".length);
        if (!UUID.test(id)) return missing();
        const config = cmsConfig(env, local);
        const metadata = await publicFetch(
          config,
          `/rest/v1/cms_media?id=eq.${id}&approved=eq.true&select=path,mime_type`,
          fetcher,
        );
        if (!metadata.ok) throw new Error("Media unavailable");
        const [media] = await metadata.json();
        if (!media) return new Response(null, { status: 404, headers });
        if (
          !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/.test(media.path) ||
          !["image/png", "image/jpeg", "image/webp"].includes(media.mime_type)
        )
          return new Response(null, { status: 404, headers });
        const file = await publicFetch(
          config,
          `/storage/v1/object/authenticated/cms-media/${media.path}`,
          fetcher,
        );
        if (!file.ok)
          return new Response(null, {
            status: file.status >= 500 ? 503 : 404,
            headers,
          });
        return new Response(request.method === "HEAD" ? null : file.body, {
          headers: { ...headers, "Content-Type": media.mime_type },
        });
      }
      let path: string;
      try {
        path = decodeURIComponent(url.pathname).replace(/\/$/, "");
      } catch {
        return missing();
      }
      if (path.includes("\\") || path.includes("\0")) return missing();
      if (path === "/sitemap.xml") {
        const records: SitemapRecord[] = loadCatalog ? (await loadCatalog()).publications.map(p => ({
          translation_id: p.translation_id, entry_id: p.entry_id, kind: p.kind, locale: p.locale, slug: p.slug,
          updated_at: p.updated_at, page_key: p.snapshot.content.data.page_key || null, noindex: p.snapshot.content.seo.noindex,
        })) : await fetchSitemap(cmsConfig(env, local), fetcher);
        const entries: string[] = [];
        for (const route of Object.keys(pages)) {
          const key = `site-seo:${route === '/' ? 'home' : route.slice(1)}`;
          const page = records.find(r => r.kind === 'page' && r.locale === 'en' && r.page_key === key);
          // An unavailable setup must not silently remove existing public URLs.
          if (!page) throw new PublicCmsError('invalid-response');
          if (!page.noindex) entries.push(`<url><loc>${absolute(route)}</loc></url>`);
        }
        if (allowIndexing)
          for (const lang of ["en", "ka"] as const) {
            const all = records.filter(r => r.kind === 'article' && r.locale === lang);
            const indexable = all.filter(r => !r.noindex);
            const page = records.find(r => r.kind === 'page' && r.locale === lang && r.page_key === 'blog');
            if (
              indexable.length &&
              page?.noindex !== true
            ) {
              // Listing includes published noindex articles too; its pages use their real count/order.
              const total = Math.ceil(all.length / PAGE_SIZE);
              for (let n = 1; n <= total; n++)
                entries.push(
                  `<url><loc>${absolute(listingPath(lang, n))}</loc></url>`,
                );
            }
            for (const a of indexable)
              entries.push(
                `<url><loc>${xmlEscape(absolute(articlePath(lang, a.slug)))}</loc><lastmod>${xmlEscape(a.updated_at)}</lastmod></url>`,
              );
          }
        const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`;
        // Never emit an invalid or silently truncated sitemap. A sitemap index is
        // required before this installation reaches the protocol's single-file limits.
        if (entries.length > 50000 || new TextEncoder().encode(xml).length > 50 * 1024 * 1024) throw new PublicCmsError('sitemap-capacity');
        return new Response(
          request.method === "HEAD"
            ? null
            : xml,
          {
            headers: {
              ...headers,
              "Content-Type": "application/xml; charset=utf-8",
              ...(!allowIndexing ? {'X-Robots-Tag':'noindex, follow'} : {}),
            },
          },
        );
      }
      const prefix = blogPath(locale);
      const listing = path === prefix || path.startsWith(`${prefix}/page/`);
      const isLanding = path === '/ai-video' || path === '/ka/ai-video';
      const pageText = path === prefix ? '1' : path.slice(`${prefix}/page/`.length);
      const pageNumber = listing && /^[1-9][0-9]{0,6}$/.test(pageText) ? Number(pageText) : 1;
      const category = url.searchParams.get('category') || undefined;
      if (listing && (!/^[1-9][0-9]{0,6}$/.test(pageText) || pageNumber > 1000000)) return missing();
      if (category && !SLUG.test(category)) return missing();
      if (listing && path !== prefix && pageNumber === 1)
        return new Response(null, {status:308,headers:{...headers,Location:listingPath(locale,1,category)}});
      const slug = path.startsWith(`${prefix}/`) ? path.slice(prefix.length + 1) : '';
      if (!isLanding && !listing && !SLUG.test(slug)) return missing();
      const query: PublicRouteQuery = {route: isLanding ? 'ai-video' : listing ? 'blog' : 'article', locale, slug, page:pageNumber, category};
      const catalog = loadCatalog ? fixtureRoute(await loadCatalog(),query) : await fetchRoute(cmsConfig(env,local),query,fetcher);
      const all = {en:articles(catalog,'en'),ka:articles(catalog,'ka')};
      if (path === "/ai-video" || path === "/ka/ai-video") {
        const page = pageRecord(catalog, "ai-video", locale);
        if (locale === "ka" && !page) return missing();
        const content = landingContent(
          catalog,
          locale,
          local || env.CONTEXT !== "production",
        );
        return html(
          200,
          {
            title:
              page?.snapshot.content.seo.title || "AI Video | Very Bad Agency",
            description:
              page?.snapshot.content.seo.description ||
              "AI Video page structure.",
            locale,
            canonical: path,
            indexable: false,
          },
          <AiVideoPage content={content} locale={locale} />,
        );
      }
      if (listing) {
        const info = catalog.listing!;
        if (!info.has_listing) return missing();
        const page = pageNumber;
        const records = all[locale], categories = info.categories;
        if (category && !categories.some((c) => c.slug === category))
          return missing();
        const total = Math.max(1, Math.ceil(info.count / PAGE_SIZE));
        if (page > total) return missing();
        const content = pageRecord(catalog, "blog", locale)?.snapshot.content;
        const title = content?.seo.title || `${text.blog} | Very Bad Agency`,
          suffix = page > 1 ? ` · ${text.page} ${page}` : "";
        const alternates =
          page === 1 &&
          !url.search &&
          info.alternate_locales?.includes('en') &&
          info.alternate_locales?.includes('ka')
            ? (["en", "ka"] as const).map((lang) => ({
                locale: lang,
                url: blogPath(lang),
              }))
            : [];
        return html(
          200,
          {
            title: title + suffix,
            description:
              (content?.seo.description || records[0]?.summary || text.empty) +
              suffix,
            locale,
            canonical: listingPath(locale, page),
            indexable:
              allowIndexing &&
              info.indexable_count > 0 &&
              content?.seo.noindex !== true &&
              !url.search,
            social: content
              ? picture(
                  catalog,
                  content.media.find((m) => m.role === "social"),
                )
              : undefined,
            alternates,
          },
          <BlogListingPage
            locale={locale}
            heading={content?.title}
            introduction={content?.summary}
            articles={records}
            categories={categories}
            category={category}
            page={page}
            total={total}
            state={!info.count ? "empty" : undefined}
          />,
        );
      }
      const article = all[locale].find((a) => a.slug === slug);
      if (!article) return missing();
      const alternates = (["en", "ka"] as const).flatMap((lang) => {
        const translation = all[lang].find((a) => a.id === article.id);
        return translation && !translation.seo.noindex ? [{ locale: lang, url: translation.url }] : [];
      });
      const related = all[locale].filter(
        (a) => article.relatedIds.includes(a.id) && a.id !== article.id,
      );
      return html(
        200,
        {
          title: article.seo.title,
          description: article.seo.description,
          locale,
          canonical: articlePath(locale, slug),
          indexable: allowIndexing && !article.seo.noindex && !url.search,
          social: article.social,
          alternates,
          schema: articleSchema(article),
          article,
        },
        <ArticlePage article={article} related={related} />,
      );
    } catch (error) {
      // Deliberately omit exception messages, URLs, headers, bodies and credentials.
      log({event:'cms_public_render_failed',route:url.pathname === '/sitemap.xml' ? 'sitemap' : url.pathname.startsWith('/cms-media/') ? 'media' : url.pathname.includes('ai-video') ? 'ai-video' : 'blog',locale,
        code:error instanceof PublicCmsError ? error.code : 'render-failure',
        ...(error instanceof PublicCmsError && error.status ? {status:error.status} : {})});
      if (url.pathname === "/sitemap.xml")
        return new Response("Sitemap temporarily unavailable", {
          status: 503,
          headers: {
            ...headers,
            "Content-Type": "text/plain",
            "Retry-After": "60",
          },
        });
      return html(
        503,
        {
          title: `${text.blog} | Very Bad Agency`,
          description: text.error,
          locale,
          indexable: false,
        },
        <BlogListingPage
          locale={locale}
          articles={[]}
          categories={[]}
          page={1}
          total={1}
          state="error"
        />,
      );
    }
  };
}

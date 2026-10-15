import React from "react";
import type { Catalog, Locale, PageMeta } from "./types";
import {
  articles,
  cmsConfig,
  fetchCatalog,
  landingContent,
  pageRecord,
  picture,
  publicFetch,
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
};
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
      const catalog = await (loadCatalog
        ? loadCatalog()
        : fetchCatalog(cmsConfig(env, local), fetcher));
      const all = { en: articles(catalog, "en"), ka: articles(catalog, "ka") };
      const hasListing = (lang: Locale) =>
        lang === "en" ||
        !!pageRecord(catalog, "blog", lang) ||
        all[lang].length > 0;
      if (path === "/sitemap.xml") {
        const entries = Object.keys(pages).map(
          (p) => `<url><loc>${absolute(p)}</loc></url>`,
        );
        if (allowIndexing)
          for (const lang of ["en", "ka"] as const) {
            const records = all[lang].filter((a) => !a.seo.noindex);
            const page = pageRecord(catalog, "blog", lang);
            if (
              records.length &&
              hasListing(lang) &&
              page?.snapshot.content.seo.noindex !== true
            ) {
              // Listing includes published noindex articles too; its pages use their real count/order.
              const total = Math.ceil(all[lang].length / PAGE_SIZE);
              for (let n = 1; n <= total; n++)
                entries.push(
                  `<url><loc>${absolute(listingPath(lang, n))}</loc></url>`,
                );
            }
            for (const a of records)
              entries.push(
                `<url><loc>${xmlEscape(absolute(a.url))}</loc><lastmod>${xmlEscape(a.updatedAt)}</lastmod></url>`,
              );
          }
        return new Response(
          request.method === "HEAD"
            ? null
            : `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`,
          {
            headers: {
              ...headers,
              "Content-Type": "application/xml; charset=utf-8",
            },
          },
        );
      }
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
      const prefix = blogPath(locale),
        listing = path === prefix || path.startsWith(`${prefix}/page/`);
      if (listing) {
        if (!hasListing(locale)) return missing();
        const pageText =
          path === prefix ? "1" : path.slice(`${prefix}/page/`.length);
        if (!/^[1-9][0-9]{0,6}$/.test(pageText)) return missing();
        const page = Number(pageText),
          category = url.searchParams.get("category") || undefined;
        if (path !== prefix && page === 1)
          return new Response(null, {
            status: 308,
            headers: { ...headers, Location: listingPath(locale, 1, category) },
          });
        const records = all[locale],
          categories = [
            ...new Map(
              records.flatMap((a) => a.categories).map((c) => [c.id, c]),
            ).values(),
          ];
        if (category && !categories.some((c) => c.slug === category))
          return missing();
        const selected = category
            ? records.filter((a) =>
                a.categories.some((c) => c.slug === category),
              )
            : records,
          total = Math.max(1, Math.ceil(selected.length / PAGE_SIZE));
        if (page > total) return missing();
        const content = pageRecord(catalog, "blog", locale)?.snapshot.content;
        const title = content?.seo.title || `${text.blog} | Very Bad Agency`,
          suffix = page > 1 ? ` · ${text.page} ${page}` : "";
        const alternates =
          page === 1 &&
          !url.search &&
          pageRecord(catalog, "blog", "en") &&
          pageRecord(catalog, "blog", "ka")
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
              (content?.seo.description || selected[0]?.summary || text.empty) +
              suffix,
            locale,
            canonical: listingPath(locale, page),
            indexable:
              allowIndexing &&
              records.some((a) => !a.seo.noindex) &&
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
            articles={selected.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
            categories={categories}
            category={category}
            page={page}
            total={total}
            state={!selected.length ? "empty" : undefined}
          />,
        );
      }
      const slug = path.startsWith(`${prefix}/`)
        ? path.slice(prefix.length + 1)
        : "";
      if (!SLUG.test(slug)) return missing();
      const article = all[locale].find((a) => a.slug === slug);
      if (!article) return missing();
      const alternates = (["en", "ka"] as const).flatMap((lang) => {
        const translation = all[lang].find((a) => a.id === article.id);
        return translation ? [{ locale: lang, url: translation.url }] : [];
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
    } catch {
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

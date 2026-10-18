import type {
  Article,
  Catalog,
  Content,
  LandingContent,
  Locale,
  Picture,
  Publication,
  PublicRouteQuery,
  RouteBundle,
  SitemapRecord,
} from "./types";
import { articlePath, mediaPath, safeUrl, UUID, SLUG } from "./urls";
import { validateContent } from "../supabase/functions/_shared/content-contract.mjs";

export type CmsConfig = { url: string; key: string; projectRef: string };
export function cmsConfig(
  env: Record<string, string | undefined>,
  local = false,
): CmsConfig {
  const url = env.CMS_PUBLIC_URL || (local ? env.VITE_SUPABASE_URL : "") || "";
  const key =
    env.CMS_PUBLIC_KEY ||
    (local ? env.VITE_SUPABASE_PUBLISHABLE_KEY : "") ||
    "";
  const projectRef =
    env.CMS_PUBLIC_PROJECT_REF || (local ? env.VITE_CMS_PROJECT_REF : "") || "";
  if (
    !/^[a-z0-9]+$/.test(projectRef) ||
    url !== `https://${projectRef}.supabase.co` ||
    !key.startsWith("sb_publishable_")
  )
    throw new Error("Public CMS configuration is unavailable");
  return { url, key, projectRef };
}
export async function publicFetch(
  config: CmsConfig,
  path: string,
  fetcher = fetch,
) {
  // Always the anonymous project key. Never forward visitor cookies/JWTs or use service-role access.
  return fetcher(`${config.url}${path}`, {
    headers: { apikey: config.key },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}
export class PublicCmsError extends Error {
  constructor(public readonly code: 'configuration' | 'timeout' | 'upstream' | 'invalid-response' | 'publication-changed' | 'sitemap-capacity', public readonly status?: number) {
    super(`Public CMS ${code}`);
  }
}
async function publicRpc(config: CmsConfig, name: string, payload: object, fetcher = fetch): Promise<unknown> {
  let response: Response;
  try {
    response = await fetcher(`${config.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: config.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    throw new PublicCmsError(error instanceof Error && ['TimeoutError','AbortError'].includes(error.name) ? 'timeout' : 'upstream');
  }
  if (!response.ok) throw new PublicCmsError('upstream', response.status);
  try { return await response.json(); } catch { throw new PublicCmsError('invalid-response'); }
}
export async function fetchRoute(config: CmsConfig, query: PublicRouteQuery, fetcher = fetch): Promise<RouteBundle> {
  const result = await publicRpc(config, 'cms_public_route', {
    p_route: query.route, p_locale: query.locale, p_slug: query.slug || '',
    p_page: query.page || 1, p_category: query.category || '',
  }, fetcher) as RouteBundle;
  if (!result || !Array.isArray(result.publications) || !Array.isArray(result.media) ||
    result.publications.some(p => !validPublication(p) || validateContent(p.snapshot.content, p.kind, {publishing: true}).length) ||
    result.media.some(m => !m || m.approved !== true || !UUID.test(m.id)))
    throw new PublicCmsError('invalid-response');
  // Broken historical dependencies are unavailable content, not an empty article
  // or silently shortened listing. Related articles' own related links are not
  // followed recursively; only the requested page's relationships are loaded.
  if (result.publications.some(p =>
    p.snapshot.content.media.some(use => !result.media.some(m => m.id === use.id)) ||
    (['article','video'].includes(p.kind) && p.snapshot.content.links.some(link => ['author','category'].includes(link.relation) &&
      !result.publications.some(dependency => dependency.entry_id === link.id && dependency.locale === p.locale && dependency.kind === link.relation)))))
    throw new PublicCmsError('invalid-response');
  if (query.route === 'blog' && (!result.listing ||
    !Number.isSafeInteger(result.listing.count) || result.listing.count < 0 ||
    !Number.isSafeInteger(result.listing.indexable_count) || result.listing.indexable_count < 0 ||
    typeof result.listing.has_listing !== 'boolean' || !Array.isArray(result.listing.categories) ||
    result.listing.categories.some(c => !UUID.test(c.id) || !SLUG.test(c.slug) || typeof c.title !== 'string') ||
    (result.listing.alternate_locales !== undefined && (!Array.isArray(result.listing.alternate_locales) || result.listing.alternate_locales.some(locale => !['en','ka'].includes(locale))))))
    throw new PublicCmsError('invalid-response');
  return result;
}
export async function fetchSitemap(config: CmsConfig, fetcher = fetch): Promise<SitemapRecord[]> {
  // Retry once if publication changed between compact keyset batches. We never
  // serve an incomplete/mixed sitemap and never retain a persistent cache.
  for (let attempt = 0; attempt < 2; attempt++) {
    const records: SitemapRecord[] = [];
    let fingerprint: string | undefined;
    let after: string | null = null;
    let changed = false;
    const deadline = Date.now() + 20000;
    while (true) {
      if (Date.now() > deadline) throw new PublicCmsError('timeout');
      const batch = await publicRpc(config, 'cms_public_sitemap', {p_after: after, p_limit: 500}, fetcher) as {fingerprint: string; records: SitemapRecord[]};
      if (!batch || !/^[a-f0-9]{32}$/.test(batch.fingerprint) || !Array.isArray(batch.records) || batch.records.length > 500 ||
        batch.records.some(r => !r || !UUID.test(r.translation_id) || !UUID.test(r.entry_id) || !['en','ka'].includes(r.locale) || !SLUG.test(r.slug) || !['article','page'].includes(r.kind) || typeof r.noindex !== 'boolean' || !Number.isFinite(Date.parse(r.updated_at))))
        throw new PublicCmsError('invalid-response');
      if (fingerprint && fingerprint !== batch.fingerprint) { changed = true; break; }
      fingerprint = batch.fingerprint;
      for (const record of batch.records) {
        if (after && record.translation_id <= after) throw new PublicCmsError('invalid-response');
        records.push(record); after = record.translation_id;
        if (records.length > 50000) throw new PublicCmsError('sitemap-capacity');
      }
      if (batch.records.length < 500) return records;
    }
    if (!changed) break;
  }
  throw new PublicCmsError('publication-changed');
}
export function validPublication(p: Publication): boolean {
  const c = p?.snapshot?.content;
  return (
    !!c &&
    UUID.test(p.entry_id) &&
    UUID.test(p.translation_id) &&
    UUID.test(p.revision_id) &&
    ["en", "ka"].includes(p.locale) &&
    SLUG.test(p.slug) &&
    p.snapshot.entry_id === p.entry_id &&
    p.snapshot.locale === p.locale &&
    p.snapshot.slug === p.slug &&
    p.snapshot.kind === p.kind &&
    typeof c.title === "string" &&
    !!c.title.trim() &&
    typeof c.seo?.title === "string" &&
    !!c.seo.title.trim() &&
    typeof c.seo?.description === "string" &&
    !!c.seo.description.trim() &&
    typeof c.seo.noindex === "boolean" &&
    c.body?.type === "doc" &&
    Array.isArray(c.media) &&
    Array.isArray(c.links) &&
    Number.isFinite(Date.parse(p.published_at)) &&
    Number.isFinite(Date.parse(p.updated_at))
  );
}
export function picture(
  catalog: Catalog,
  use: Content["media"][number] | undefined,
): Picture | undefined {
  if (!use || !use.alt?.trim()) return;
  const media = catalog.media.find((m) => m.id === use.id && m.approved);
  if (
    !media ||
    !Number.isInteger(media.width) ||
    !Number.isInteger(media.height) ||
    media.width! < 1 ||
    media.height! < 1
  )
    return;
  return {
    src: mediaPath(media.id),
    alt: use.alt,
    width: media.width!,
    height: media.height!,
  };
}
export function articles(catalog: Catalog, locale: Locale): Article[] {
  const find = (id: string, kind: string) =>
    catalog.publications.find(
      (p) => p.entry_id === id && p.kind === kind && p.locale === locale,
    );
  return catalog.publications
    .filter(
      (p) => p.kind === "article" && p.locale === locale && validPublication(p),
    )
    .flatMap((p) => {
      const c = p.snapshot.content;
      const authors = c.links
        .filter((l) => l.relation === "author")
        .flatMap((l) => {
          const author = find(l.id, "author");
          return author
            ? [
                {
                  id: author.entry_id,
                  name: author.snapshot.content.title,
                  body: author.snapshot.content.body,
                  url: safeUrl(author.snapshot.content.data.profile_url),
                },
              ]
            : [];
        });
      // A broken publication dependency must not create a thin public article.
      if (
        !authors.length ||
        !c.summary?.trim() ||
        !c.introduction?.trim() ||
        !c.body.content?.length
      )
        return [];
      const categories = c.links
        .filter((l) => l.relation === "category")
        .flatMap((l) => {
          const category = find(l.id, "category");
          return category
            ? [
                {
                  id: category.entry_id,
                  slug: category.slug,
                  title: category.snapshot.content.title,
                },
              ]
            : [];
        });
      const cover = picture(
        catalog,
        c.media.find((m) => m.role === "hero"),
      );
      if (cover && c.cover_caption) cover.caption = c.cover_caption;
      return [
        {
          id: p.entry_id,
          locale,
          slug: p.slug,
          url: articlePath(locale, p.slug),
          title: c.title,
          summary: c.summary,
          introduction: c.introduction,
          body: c.body,
          authors,
          categories,
          publishedAt: p.published_at,
          updatedAt: p.updated_at,
          cover,
          social:
            picture(
              catalog,
              c.media.find((m) => m.role === "social"),
            ) || cover,
          media: Object.fromEntries(
            c.media.flatMap((m) => {
              const image = picture(catalog, m);
              return image ? [[m.id, image]] : [];
            }),
          ),
          seo: c.seo,
          showToc: c.show_toc === true,
          sources: (c.sources || []).flatMap((s) => {
            const url = safeUrl(s.url);
            return url && s.label?.trim() ? [{ label: s.label, url }] : [];
          }),
          relatedIds: c.links
            .filter((l) => l.relation === "related")
            .map((l) => l.id),
        },
      ];
    })
    .sort(
      (a, b) =>
        b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
    );
}
export function pageRecord(
  catalog: Catalog,
  key: string,
  locale: Locale,
): Publication | undefined {
  return catalog.publications.find(
    (p) =>
      p.kind === "page" &&
      p.locale === locale &&
      p.snapshot.content.data.page_key === key,
  );
}
export function landingContent(
  catalog: Catalog,
  locale: Locale,
  development: boolean,
): LandingContent {
  const page = pageRecord(catalog, "ai-video", locale)?.snapshot.content;
  const contact = pageRecord(catalog, "ai-video-contact", locale)?.snapshot
    .content;
  return {
    heading: page?.title,
    description: page?.summary,
    hero: page
      ? picture(
          catalog,
          page.media.find((m) => m.role === "hero"),
        )
      : undefined,
    cta:
      page?.data.cta_label && safeUrl(page.data.cta_url)
        ? { label: page.data.cta_label, url: safeUrl(page.data.cta_url)! }
        : undefined,
    videos: catalog.publications
      .filter(
        (p) =>
          p.kind === "video" &&
          p.locale === locale &&
          p.snapshot.content.data.collection_key === "ai-video",
      )
      .flatMap((p) => {
        const c = p.snapshot.content,
          url = safeUrl(c.data.media_url, false);
        if (!url) return [];
        return [
          {
            id: p.entry_id,
            title: c.title,
            description: c.summary,
            url,
            poster: picture(
              catalog,
              c.media.find((m) => m.role === "hero"),
            ),
            captions: safeUrl(c.data.captions_url, false),
            transcript: c.data.transcript,
            order: p.snapshot.sort_order,
            categories: c.links
              .filter((l) => l.relation === "category")
              .flatMap((l) => {
                const cat = catalog.publications.find(
                  (p) =>
                    p.entry_id === l.id &&
                    p.locale === locale &&
                    p.kind === "category",
                );
                return cat
                  ? [
                      {
                        id: cat.entry_id,
                        slug: cat.slug,
                        title: cat.snapshot.content.title,
                      },
                    ]
                  : [];
              }),
          },
        ];
      })
      .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)),
    faqs: catalog.publications
      .filter(
        (p) =>
          p.kind === "faq" &&
          p.locale === locale &&
          p.snapshot.content.data.page_key === "ai-video",
      )
      .sort((a, b) => a.snapshot.sort_order - b.snapshot.sort_order)
      .map((p) => ({
        id: p.entry_id,
        question: p.snapshot.content.title,
        answer: p.snapshot.content.body,
      })),
    contact: contact
      ? { heading: contact.title, text: contact.summary }
      : undefined,
    development,
  };
}

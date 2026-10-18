# Step 5 — editable page structures

Step 6 supersedes the full-catalog read and static existing-page SEO descriptions below. See [ARCHITECTURE-MAINTENANCE.md](ARCHITECTURE-MAINTENANCE.md) for the current query architecture, source boundaries, publishing controls, and verified development status. The page/section mapping below remains applicable.

Checkpoint: `checkpoint/step-5-page-structures-start` at `651d70e`. The owner explicitly approved isolated Netlify server rendering for new pages and the sitemap. No production deployment or external-blog migration was performed.

## Routes and rendering

| Route | Behavior |
| --- | --- |
| `/ai-video` | Five independent sections, always noindex, never in the sitemap. Development placeholders only outside production. |
| `/blog` | Published CMS article listing; honest empty state until content exists. |
| `/blog/page/2` and subsequent pages | Nine records per page, real links, independent canonical URLs. Out-of-range pages return 404; page 1 redirects to `/blog`. |
| `/blog/:slug` | Published article HTML, metadata and matching structured data in the initial response. Missing/unpublished articles return 404. |
| `/ka/blog`, `/ka/blog/page/:number`, `/ka/blog/:slug` | Independent Georgian publications; no English content fallback. No Georgian listing is created until a published Georgian listing record or article exists. |
| `/ka/ai-video` | Requires its own published Georgian page record; always noindex. |
| `/cms-media/:uuid` | Read-only proxy for approved CMS images. The bucket remains private; a private/unapproved object returns 404. |
| `/sitemap.xml` | Existing five URLs plus eligible published blog routes in an explicitly enabled production environment. CMS outages return 503 rather than a stale sitemap. |

The server function uses React's existing server renderer; no framework was added. It does not ship new client JavaScript or modify the existing React router. Links perform ordinary document navigation. Vite preview uses the same request handler through `build/content-pages.ts`. Only the new routes and sitemap are routed to `netlify/functions/content-pages.mts`. Existing pnpm deployment commands remain intact.

Every request reads anonymous published snapshots and approved media from Supabase. No visitor session is forwarded, no service-role key is used, and no persistent rendered-page cache is introduced. HTML, sitemap and media responses use `no-store` at the browser/CDN layers so unpublishing and approval withdrawal take effect on the next request. Large future inventories should replace the full request-scoped catalog reads with database-side pagination and targeted dependency queries; no arbitrary project/article cap is imposed now.

## Component organization

`content-pages/ai-video/` contains `HeroSection`, `WorksSection`, `CalculatorSection`, `FaqSection`, `ContactSection`, composed by `AiVideoPage`. Stable IDs are `ai-video-hero`, `ai-video-works`, `ai-video-calculator`, `ai-video-faq`, `ai-video-contact`, in that order.

`content-pages/blog/` separates listing/cards/pagination/state components from breadcrumbs, article header, cover, table of contents, body, author information, sources, related articles and contextual contact CTA. Optional blocks render only when populated. The calculator has no controls, prices, formulas or generated results.

`content-pages/cms.ts` adapts the existing CMS model into typed page inputs. `types.ts` defines those interfaces, `seo.tsx` handles document metadata, and `shared/RichTextBody.tsx` renders the restricted document schema. Styles are isolated in `content-pages/styles.css`. CMS fields cannot supply classes, layout, typography or animation settings. Existing public CSS and JavaScript build hashes remain unchanged.

## CMS field mapping

| CMS record | How to edit/use it |
| --- | --- |
| Page with `page_key=ai-video` | Title = hero heading; summary = description; hero media = optional image; `cta_label` and `cta_url` = primary CTA. |
| Video with `collection_key=ai-video` | Title, summary, media URL, hero poster/alt, category relations, order, captions URL, transcript. Separate from portfolio `work` records and Google Sheets. |
| FAQ with `page_key=ai-video` | Title = question; rich-text body = answer; order controls placement. No placeholder questions are stored. |
| Page with `page_key=ai-video-contact` | Title and summary = contact heading/supporting text. Approved contact destinations remain the verified existing email/calendar links in code. |
| Page with `page_key=blog` | Title and summary = listing heading/introduction; SEO title/description/social media are localized. Page keys are unique per language for drafts and public snapshots. |
| Article | Existing title, introduction, summary, body, author/category/related relations and SEO. Optional `cover_caption`, `show_toc`, and `sources: [{label,url}]`. |
| Media | Existing approved-media model plus decoded width/height on new uploads. Alt text stays on each language's media association. Older assets without dimensions are omitted from public image blocks until reviewed/backfilled. |

The additive migration is `supabase/migrations/202610160003_page_structures.sql`. It adds dimensions, unique page keys, restricted table/image nodes, optional editorial fields and publication-date protection. No content is seeded and no grants/RLS policies are relaxed. It is applied to the confirmed development project `frewjafewmpgzzmgwdxe`. As with Step 4, reconcile CLI migration history before a future `supabase db push`.

The admin now supports simple editable tables, inline image references, cover captions, a TOC toggle and explicit source links. Select article media with localized alt text before inserting an inline image. Images refer to media UUIDs, not arbitrary image URLs. The first table tool inserts two columns; larger structured tables can be supplied through the existing validated article API. Manual and future AI-assisted content use this same document model and public template. Existing authenticated editorial previews remain private; there is no unauthenticated draft-preview URL.

Publication dates come from persisted publication history. No-op/SEO-only republishing preserves the modification date; substantive content changes advance it. Unpublish/republish preserves the first publication date. Dates never derive from page load time. Historical dates from before this migration are not rewritten.

## SEO and environment

- Titles, descriptions, canonicals, social metadata, document language and article content are server rendered.
- Reciprocal article language links use stable entry IDs and only published translations. Listing alternates require both localized page records. No `x-default` or fictional Georgian pages are manufactured.
- Article and breadcrumb JSON-LD describe the same titles, authors, images and dates shown on the page. JSON is escaped; arbitrary CMS HTML, attributes, scripts, unsafe URLs and unapproved image references are not rendered.
- Category navigation appears only for categories used by articles. Filters/query combinations are noindex, are absent from sitemaps, and use the unfiltered listing canonical. Empty category selections return 404.
- Covers have intrinsic dimensions and eager loading; lower article/card images use lazy loading. Tables scroll within their own region on narrow screens.
- The unfinished AI Video page and empty Blog are excluded from indexing. Local/preview environments remain noindex regardless of CMS flags.

The future Netlify function needs `CMS_PUBLIC_URL`, `CMS_PUBLIC_KEY` (publishable only), `CMS_PUBLIC_PROJECT_REF`, and `CMS_PUBLIC_ENV` in its Functions environment. Local preview reuses the existing ignored development `VITE_*` configuration. New blog indexing requires both `CONTEXT=production` and `CMS_PUBLIC_ENV=production`; do not enable this for the development database. No remote Netlify environment variables were changed in this step.

Guidance checked against official Google documentation: [Article markup](https://developers.google.com/search/docs/appearance/structured-data/article), [pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading), [localized URLs](https://developers.google.com/search/docs/specialty/international/localized-versions), and [AI search features](https://developers.google.com/search/docs/appearance/ai-features). These foundations do not guarantee rankings, rich results or AI-search visibility. No special AI SEO files or markup were added.

## Verification and remaining work

Automated checks cover initial article HTML/schema, real pagination, empty/loading/error states, missing/draft 404s, translated URLs and alternates, category exclusions, sitemap eligibility, safe rich text, images/tables, fresh reads, anonymous-only requests and private media. Isolated PostgreSQL tests cover the new schema and date behavior alongside Step 4's security tests. Fixtures are generated only in ignored `.local-preview/page-tests/`, served temporarily on localhost for visual checks, and never published in Supabase. The existing DEV TEST draft was used for a table-save check, then restored through its revision history.

The actual development CMS currently has no published articles, so `/blog` correctly shows its empty state. The known private test article returns 404. A real published editorial article and real Georgian translations still need owner review before publication. Final designs, AI Video copy/media/FAQs, calculator design/requirements, larger table-editor controls, production environment setup, Netlify hosted response verification and Google indexing checks remain pending. The external blog URL and all existing navigation links remain unchanged.

Final checks on 2026-10-16: 31 CMS/API/page tests passed; admin and page/server TypeScript checks passed; production and preview builds passed; all seven existing SEO/preservation checks passed on both builds. The actual Netlify function was separately bundled and executed locally against the development CMS, returning 200/noindex for the empty blog. No hosted Netlify deployment was performed. The original desktop homepage screenshot matches pixel for pixel (1314 × 1236). Mobile checks used 382 px iframe viewports for actual AI Video/empty Blog routes and an isolated article fixture, with no document-level horizontal overflow. Both new preview tabs had no captured console errors or warnings. Screenshots are in ignored `.local-preview/step-5/`.

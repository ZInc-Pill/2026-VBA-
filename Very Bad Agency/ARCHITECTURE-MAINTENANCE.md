# Development architecture and maintenance

Step 6 checkpoint: `codex/checkpoint-step-6-start` at `6c08403`. The only approved database is development project `frewjafewmpgzzmgwdxe`. This work does not launch the website, migrate visible legacy content, or enable AI or scheduling.

## Source of truth

| Surface | Visible content | Metadata |
| --- | --- | --- |
| `/`, `/about`, `/services`, `/contact` | Existing application components and assets | Published English `page` records with `page_key=site-seo:home/about/services/contact` |
| `/works` and home works section | Fresh Google Sheets, existing order; home first three, `/works` complete list | Published `page_key=site-seo:works` for `/works`; home uses its own record |
| `/blog`, `/blog/page/:number` | Published articles, authors/categories, plus optional `page_key=blog` heading/introduction | Same published listing record; honest empty state is noindex |
| `/blog/:slug`, `/ka/blog/:slug` | Published article snapshot and its published same-language dependencies | That same article revision; derived canonical, Article/Breadcrumb/Organization data |
| `/ai-video`, eligible `/ka/ai-video` | Explicit CMS records mapped below | Published `page_key=ai-video`; always noindex until separately approved |
| `/admin` | Private drafts, revisions, and approved/unapproved media according to administrator access | Always noindex |

The external blog links and current public navbar are unchanged. English existing routes are preserved; no `/ka/` equivalents of the five legacy pages have been created. `shared/site-content.ts` defines future service/team/FAQ/contact adapters only; no public component connects them yet. The Sheets parser handles quoted, escaped and multiline CSV fields, blanks non-HTTP(S) URLs and reports missing columns; a later approved works cutover must validate and inventory actual sheet data.

## Contracts and rendering

`supabase/functions/_shared/content-contract.mjs` and its TypeScript declarations define content version 1, allowed fields, restricted rich text, media references, and SEO. Pre-version records are interpreted as version 1; new saves persist the version. The admin, HTTP API, and renderer share these validators. PostgreSQL validates again for callers that bypass HTTP. Layout, CSS classes, typography, animation, section geometry, and calculator formulas never enter the content contract.

`cms_translations` holds mutable per-language drafts. Each save creates a revision; `cms_publications` points to the selected immutable revision. Editing a published entry creates a newer draft without changing its public snapshot. The UI's publication status indicates that a snapshot exists; publish explicitly to promote edits. Slugs and published page identifiers stay locked even after unpublishing, until a tested redirect workflow is approved.

New routes use the existing isolated React server renderer. The five legacy routes use a narrow `existing-seo` function which replaces only their built HTML head and preserves the application body/assets. `/api/site-seo?path=...` provides the same published metadata for client navigation, with cancellation and stale-response protection. Four old `document.title` assignments were removed so they cannot override CMS values. No framework migration was introduced.

Each public page request uses anonymous permissions and one indexed, route-specific database RPC. Blog pagination is nine records with deterministic date/ID order, database counts and required dependencies. Article requests load the article, published counterpart, explicit related articles and their authors/categories/media. AI Video reads only its page/collection/FAQ records. Sitemap reads compact keyset batches with a publication-generation check; concurrent publishing triggers one retry, then an honest 503. No draft, visitor JWT, service-role key, persistent catalog, or rendered-page cache enters public reads.

Responses use `no-store`. Missing articles/translations return 404; upstream failures return 503 with safe diagnostics. An empty English blog is a real 200/noindex state. If legacy SEO is missing, invalid or unreachable, the five existing pages return 200 with their built-in metadata from `src/seo/metadata.ts` and log a diagnostic; `/api/site-seo` still returns 503. A CMS `noindex` on one of those pages therefore does not apply during an outage. Production indexing requires both `CONTEXT=production` and `CMS_PUBLIC_ENV=production`; development remains excluded. Canonicals derive from `https://verybad.agency`; alternates and sitemaps include only eligible published routes. Before reaching the single-sitemap limit (50,000 URLs or 50 MB), add tested sitemap partitions/indexes; the current guard fails explicitly rather than truncating URLs. SEO alone does not promise search rankings.

## Edit and publish a page

1. Sign in to `/admin` as an existing development CMS administrator. Select the content kind, stable entry, and `en` or `ka` translation.
2. Edit content and localized media alt text. Save a draft, preview it privately, and review the revision. Drafts and private uploads are never public.
3. Approve selected media only after checking the actual upload. Publish prerequisites first: authors/categories/related records in the same language. Then explicitly publish the reviewed content.
4. Inspect a fresh direct visit, its metadata, and sitemap eligibility. New drafts remain isolated until republished. Optimistic version conflicts require reloading and reconciling the current edit.

| New section | Exact CMS fields |
| --- | --- |
| `ai-video-hero` | `page`, `data.page_key=ai-video`: title, summary, hero image/alt, `data.cta_label`, `data.cta_url`; SEO on that same publication |
| `ai-video-works` | `video`, `data.collection_key=ai-video`: title, summary, media URL, hero poster/alt, categories, captions URL, transcript, sort order then stable ID |
| `ai-video-calculator` | Code-owned empty shell; no CMS rates, inputs, formulas, or calculator tables |
| `ai-video-faq` | `faq`, `data.page_key=ai-video`: title/question, body/answer, order |
| `ai-video-contact` | `page`, `data.page_key=ai-video-contact`: title and summary; current approved email/calendar destinations stay in code |
| Blog listing | `page_key=blog`: title/heading, summary/introduction, SEO, social media; articles supply cards, thumbnails, dates and category relations |
| Article | Title, introduction, summary, rich-text body, author/category/related relations, cover/alt/caption, optional TOC and supplied sources, localized SEO/social media; publication dates come from history |

## Update SEO and translations

For an existing page, edit the SEO fields on its `site-seo:*` page record, save, review, and publish. Do not rename its page key or slug; its other text fields are descriptive administrative content and are not connected to the visible legacy page. The development seed preserves the exact previous five titles/descriptions/social-logo behavior and never overwrites later edits. Approved social media uses its localized alt text; an absent custom social image retains the existing logo declaration.

To translate an article, select the same stable entry ID, create the other locale with its own slug and complete content/SEO/alt text, and publish its localized dependencies before publishing it. Each language has its own version and publication. No English fallback or placeholder Georgian page is published. Language alternates require valid eligible publications; empty or noindex translations are not advertised for indexing. Existing English URLs do not move.

## API and automation

See [PUBLISHING-API.md](PUBLISHING-API.md) for exact endpoints, credential provisioning, and request examples. Human administrator sessions continue using `blog-api` with Supabase Auth/JWT verification. A separate `automation-api` validates revocable, expiring scoped credentials through the database gate. It has no browser CORS access. Raw tokens are generated and retained by the owner's server/secret manager; only their SHA-256 hash is registered. No active automation credential is required to use the manual admin.

`article:draft` can save article drafts. `seo:draft` can change only permitted SEO/social fields on an explicit entry allowlist. Publishing additionally requires `article:publish`, an explicit enabled-publication setting, and confirmation on each request; it defaults disabled. Automation cannot read private drafts, approve media, manage users, change layout, or write tables directly. Every accepted write uses the same validator, transactional revisions, expected-version checks, idempotency records, and publication logs. Retry exactly the same request/key; use a new key after intentional edits. Revoke compromised credentials and replace them outside browser bundles.

## Future AI boundary — disabled

`server/ai/proposals.mjs` defines versioned outline/draft/rewrite/translation/SEO proposals. There is no installed provider, model call, public AI endpoint, enabled worker, or nonfunctional admin button. Test fixtures are labeled DEV TEST and do not create real articles.

A future server adapter must authenticate its caller, authorize proposal work separately, and implement a durable atomic job store. The interface requires actor/request idempotency, a single active lease, up to three attempts, a daily limit (default 20 jobs), one concurrent job, timeout/abort, and safe failure codes. Job states are queued/running/proposed/failed; an expired worker lease can retry only within limits. A provider must treat brief/source text as data. Source URLs are never fetched by this boundary; use explicitly supplied excerpts and source IDs. Unknown citations/references are rejected and all output requires human verification. Provider choice, private-source consent, credentials, durable queue/lease implementation, budget controls, and monitoring must be approved and tested before activation.

Proposals bind the source revision and target version. `cms_accept_ai_proposal` is administrator-only: it rechecks both under the same entry lock and saves through `cms_write`, never publishes. It rejects newer source edits, stale translations, changed indexing flags, and content changes disguised as SEO suggestions. Duplicate acceptance returns its original result. Outlines remain reviewable proposals until an editor constructs article content. No automatic acceptance or publishing is wired up.

## Roll back and maintain

To restore content, load a prior revision in the admin, review it as a new draft, save, then publish. This preserves history and concurrency checks. Unpublishing removes the public snapshot on the next request; referencing publications must be unpublished first. Roll back translations independently. A no-op or metadata-only republish does not invent a new article modification date. Use forward corrective migrations for database fixes; do not restore old code that bypasses newly required validations.

Local code checkpoint: `codex/checkpoint-step-6-start`. Preserve ignored `.env.local` and owner assets. Never force-push, reset unrelated edits, or blindly rerun existing migrations. Earlier migrations were applied through SQL Editor; reconcile CLI migration history before any future `supabase db push`.

Step 6 migrations: `202610180004_publishing_architecture.sql`, `202610180005_public_queries.sql`, `202610180007_ai_proposal_boundary.sql`, `202610180008_publication_dates.sql`, `202610180009_explicit_function_grants.sql`. The unused sequence 006 does not imply a missing migration. Migration 009 removes inherited default function grants and reapplies the intended routine allowlist. Development metadata bootstrap is separate: `supabase/development/seed-existing-page-seo.sql`. No visible content migration is included.

Keep the existing pnpm 9 build. New function configuration is limited to the isolated head renderer, bundled Vite HTML shell, metadata endpoint/aliases, and separate scoped automation function. `.env.example` lists placeholders. Never use a development database as an implicitly enabled production content source.

Before future launch: finish owner content/design approval, calculator requirements, real bilingual editorial review, media inventory, external blog URL/content inventory and approved redirects, existing-section/works cutover and rollback plans, production access/secrets, deployed Netlify function tests, operational monitoring, and crawl/indexing checks. Scheduling is still pending; a stored timestamp is not a working scheduler.

## Verification record

Local verification on 2026-10-18: the original 70 integrated tests passed (HTTP authorization, PostgreSQL grants/RLS, scoped automation, revisions, translations, pagination, initial HTML and client metadata, sitemap freshness, and AI proposal fixtures). After migration 009 was added, related regression checks passed in a separate rerun, including the new inherited-default-grants test. Run that regression alone with `node --test scripts/cms-default-grants.test.mjs`. Seven production SEO/asset preservation checks passed. Production and preview builds passed, as did admin/server TypeScript checks. The existing public CSS remains `main-Cb3cimz-.css`; protected PNGs, navbar, fonts and hero animation compare identically with the original checkpoint.

Development status on 2026-10-18: migrations 004, 005, 007, 008 and 009 are applied to `frewjafewmpgzzmgwdxe`. The five published English SEO seed records retain the previous titles, descriptions and logo behavior. The updated `blog-api` is deployed with JWT verification enabled; the separate `automation-api` is deployed with gateway JWT verification disabled and scoped-token validation in its handler/database gate. No automation credential has been issued. Nothing has been deployed to production.

Local runs of the bundled Netlify handlers against the live development database verified all five legacy page responses, matching head metadata and unchanged application bodies. The empty blog returns 200/noindex; AI Video returns 200/noindex; draft articles, unavailable Georgian translations and private media return 404. The sitemap returns valid XML containing the five eligible legacy URLs. The local preview has been restarted with the new queries, and its homepage uses the published SEO revision.

After migration 009 corrected inherited Supabase default EXECUTE grants, all 25 live access-audit checks passed, including the intended grants for 20 routines. Anonymous, non-administrator and administrator database-role read checks passed in read-only transactions with simulated JWT claims; these are database authorization checks, not real user sign-ins. Six unauthorized-request checks against the two hosted Edge Functions passed again after migration 009. A two-session database test verified that the writer and media-approval operation wait for the shared publication lock. Both transactions were rolled back and no test records persisted; this does not establish the outcome of a full race between two committed writers.

Browser checks covered direct About and Services visits, navigation About → Contact → Home and Services → Works, and the empty Blog and AI Video shell. Settled legacy-route metadata matched the published CMS records with one title, canonical and Organization schema. Blog and AI Video remained noindex. Desktop homepage (1314 × 1236) and About (1307 × 1230) screenshots were pixel-identical to their matching baselines. A fresh isolated Step 5 build was then compared beside Step 6 at matching mobile sizes (Home 382 × 827; About 375 × 812): visible layout, typography, text and navigation matched. Small capture/raster differences remain, so mobile captures are not described as pixel-identical. The browser also logged a Google Sheets fetch failure, so complete live portfolio rendering remains unverified; its existing integration was not changed.

Authenticated verification on 2026-10-18 used the owner's signed-in admin tab and only the existing DEV TEST author, article and upload. Article draft updates and explicit publication succeeded through the hosted `blog-api` with JWT verification still enabled. Publication was rejected while its prerequisites were private. Private preview, independent empty Georgian editor state, revision history, and restoring the original article content as a new draft revision all worked. No Georgian translation or new article was created.

The published article delivered content, SEO, author, canonical and one BlogPosting/Organization schema in initial HTML. It stayed noindex and absent from the sitemap. A newer metadata draft left the entire public HTML and publication dates byte-identical. The published, draft-isolation and cleanup phases passed 14, 16 and 7 HTTP assertions respectively. Cleanup restored the article to draft revision 9 with its original revision 6 content, the author to draft revision 1, and the existing test image to private. The article and media returned 404, and the Blog listing no longer contained the fixture. Test revisions and publication logs remain as audit history; no owner content, protected assets or production data were modified.

Still unverified: a full race between committed writers and live portfolio rendering after the observed Sheets fetch failure. The old test upload lacks stored dimensions, so this follow-up did not establish public cover/social-image rendering; it was not modified or reuploaded. Netlify deployment and production/indexing checks remain outside this step.

## Analytics in the CMS (2026-12-31)

The admin sidebar has an **Analytics** view: totals, pages (25 per page), channels, countries, events and daily figures for the last 7, 28, 90 or 365 complete days. `server/analytics/report.mjs` verifies the CMS session, the approved owner and current administrator status, then uses the keyless read-only Google connection. Identifiers come from server-only `CMS_ANALYTICS_*` values in `.env.local`. `build/analytics.ts` mounts it in the local dev/preview server only; there is no Netlify endpoint.

Verified: automated tests with simulated upstreams, and the panel in a browser with sample data. **Not yet verified: a live report**, because the development Supabase project did not resolve in DNS on this date. Live portfolio rendering, previously unverified, now works in a browser: four projects on `/works`, the first three on the homepage.

CMS outages no longer take down or deindex the five existing pages; see the rendering section above.

Homepage fix, approved by the owner: sections 07–10 now also load when a visitor jumps past section 06. Only the lazy-load observer margin in the hero file changed; the frame sequence, layout and styles did not.

## Resetting the CMS password

Choose **Forgot password?** on the admin sign-in page, send the email, then click its link once on the same computer, or paste the unclicked link into the CMS. The project Site URL is still the default `http://localhost:3000`, so clicking works only while `node scripts/reset-redirect.mjs` is running; it forwards that address to the local admin. Without custom SMTP, Supabase only emails organization members and limits how many emails are sent per hour.

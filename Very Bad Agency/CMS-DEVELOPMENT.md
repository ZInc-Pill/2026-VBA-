# Development CMS foundation

The current Step 6 integration guide is [ARCHITECTURE-MAINTENANCE.md](ARCHITECTURE-MAINTENANCE.md), with API details in [PUBLISHING-API.md](PUBLISHING-API.md). The notes below describe the original foundation; use the current guide for dynamic SEO, scoped automation, and development application status.

Checkpoint: `checkpoint/step-4-cms-start` (`71c462d`).

Selected project: `frewjafewmpgzzmgwdxe`, confirmed by the owner as development-only even though Supabase labels its default branch “Production”. Never apply these migrations to another project by inference. No public website content is imported or connected.

## Local configuration

Copy `.env.example` to ignored `.env.local` and set:

- `VITE_CMS_ENV=development`
- `VITE_CMS_PROJECT_REF`: the approved development project reference
- `VITE_SUPABASE_URL`: that project's HTTPS URL
- `VITE_SUPABASE_PUBLISHABLE_KEY`: browser-safe `sb_publishable_…` key

Only the admin entry point consumes these variables. The public website does not import the Supabase client. The selected project's browser-safe values are configured locally; no privileged credentials are present. Never place database passwords, access tokens, service-role keys or AI credentials in `VITE_*` variables or source control.

Use the project's pinned pnpm 9. Local commands:

```powershell
pnpm exec tsc -p admin/tsconfig.json
node --test scripts/cms-policies.test.mjs scripts/cms-api.test.mjs
$env:CONTEXT = 'production'
pnpm build
$env:EXPECT_INDEXABLE = 'true'
node --test scripts/seo.test.mjs
# Restore the noindex preview build after production verification.
$env:CONTEXT = 'deploy-preview'
pnpm build
```

The existing preview is http://127.0.0.1:5173/ and the separate admin is `/admin`. Avoid starting a second process on that port. Admin configuration changes require a rebuild. The existing public CSS is preserved byte-for-byte: the build excludes the new admin and Supabase sources from the public Tailwind wildcard scan. Admin CSS is loaded only by its separate HTML entry point.

## Schema and security

Apply in order to the confirmed development project:

1. `supabase/migrations/202610160001_cms_foundation.sql`
2. `supabase/migrations/202610160002_cms_storage.sql`

These migrations create only new `cms_*` tables/functions and the private `cms-media` bucket. They do not seed content or grant an administrator automatically. Existing Supabase Auth/Storage tables remain owned by Supabase; only policies for the new bucket are added.

Content kinds: page, service, team, FAQ, contact, work, optional case study, article, author, category, video. No calculator model is included. Stable entry UUIDs group independent English and Georgian translations. Each kind/locale/slug is unique. Cross-record relationships and media usages have foreign keys. Kind-specific data keys and rich-text structures are validated by PostgreSQL; unsupported layout/CSS/animation fields are rejected.

`cms_translations` holds the latest draft. `cms_revisions` contains immutable snapshots. A publication is a separate snapshot in `cms_publications`, never a filtered view of mutable drafts. Saving a new draft cannot change the public record. Publication requires nonempty metadata/content, an already-published same-language author for articles, valid references, approved hero media for articles/works/videos, and localized alt text. Editors remain responsible for factual accuracy and actual translation quality. Publication means available in the development CMS API and the new Step 5 preview routes. Existing website sections remain disconnected.

Only database operators can manage `cms_admins`. Authenticated users cannot enroll themselves. Browser clients cannot directly modify entries, translations, publications, revisions or logs: all content writes use the permission-checked `cms_write` transaction. Anonymous users can read only publication snapshots and approved media metadata. Non-admin authenticated users receive the same public content, never drafts. All CMS tables have RLS; grants are restricted explicitly.

The admin uses Supabase email/password sign-in with sessions stored in sessionStorage. Configure the development project's Auth provider settings, disable open signups, and create the owner's account through the trusted Supabase dashboard. No invitation email is sent by this implementation. Password creation stays with the owner. After verifying the exact intended Auth UUID, a database operator can grant access:

```sql
-- Replace only after verifying this is the intended development administrator.
insert into public.cms_admins(user_id) values ('OWNER_AUTH_USER_UUID');
```

The storage bucket stays private. Public reads of approved objects use the authenticated Storage download endpoint with the browser-safe project key and RLS; `/object/public/` URLs intentionally do not work. Admin previews use downloaded blobs, not long-lived signed URLs. Uploads are limited to 10 MB PNG/JPEG/WebP files; the UI checks MIME, magic bytes and decodability. Storage enforces size/MIME and admin-only insertion. An administrator explicitly reviews/approves media; that trusted approval is not an antivirus/content-scanning service. No upload overwrite/delete policy is provided. Approval withdrawal is blocked while a publication still references the object.

## Admin capabilities

- Lists/create/edit forms for all content kinds, ordering and typed extra fields.
- Independent en/ka drafts and SEO controls; rich-text paragraphs, H2/H3, lists, quotes, bold/italic and validated links.
- Private media upload/selection, localized hero/social-image alt text, explicit public-media approval.
- Draft saving, authenticated in-page content preview, publish/unpublish, revision history and restoration as a new draft.
- Optimistic concurrency protects against overwriting newer drafts. Failed/uncertain requests retain their idempotency key for safe retry.

Preview is an editorial content preview, not a representation of the future article/AI-video page design. Step 5 adds isolated `/blog` and `/ai-video` structures; see `PAGE-STRUCTURES.md` for rendering, localized routes and the additive migration. Case-study templates remain pending. Scheduling has a database timestamp only and no operational UI. AI assistance is pending; there are no fake AI buttons or provider calls. Existing Sheets works remain unchanged, including the homepage's first three records.

## Versioned blog publishing API

Source: `supabase/functions/blog-api/`. Deploy only to the selected development project after inspecting that reference. Set the Edge Function environment variable `CMS_PROJECT_REF` to the selected reference. Supabase provides `SUPABASE_URL` and `SUPABASE_ANON_KEY`; no service-role client is used. Keep gateway JWT verification enabled (`verify_jwt = true`). The handler also validates the user with Auth and checks CMS administrator membership before reading a request body or writing data.

Routes beneath `/functions/v1/blog-api/v1/articles`:

- `POST /`: create an article draft; supply a stable client-generated `entry_id` UUID and `expected_version: 0`.
- `PUT /:entry_id`: update a draft with its current `expected_version`.
- `POST /:entry_id/publish`: explicitly publish an existing validated draft; requires `confirm_publish: true`, `locale`, and `expected_version`.

Supply `Authorization: Bearer <administrator user access token>`, the browser-safe `apikey` header for the Supabase gateway, JSON content, and a UUID `Idempotency-Key`. Use a dedicated development administrator identity for integration tests. This foundation does not introduce unrestricted service-role automation credentials or a machine-client credential issuer. Future scoped automation credentials require a separate decision.

Draft request content follows `admin/model.ts`: `title`, `summary`, `introduction`, structured `body`, typed `data`, `seo` (`title`, `description`, `noindex`), `media` references with role/alt, and `links` with relation/target ID. `kind` is forced to article by the HTTP handler. Manual and API authoring use the same database validator and immutable revision model.

Idempotency is transactional per actor/key. Identical retries return the recorded result; a changed payload with the same key returns 409. Revision conflicts also return 409. Invalid publication returns 422. Missing/invalid credentials return 401, and signed-in non-admins return 403. No draft-reading HTTP endpoint is exposed. CORS allows only `http://127.0.0.1:5173` and `http://localhost:5173`; server callers can omit Origin. The admin creates/updates/publishes articles through this HTTP API with its user JWT. Other content and unpublishing use the same protected database RPC directly.

Successful saves, publications and unpublications have database logs and revision IDs. Failed authentication/validation responses create no content changes; operational failure logging belongs in Edge Function logs. Publication dates originate from the database. No scheduler, rendered-page invalidation, production release pipeline, AI provider or public CMS integration is claimed.

## Verification and limitations

`cms-policies.test.mjs` runs actual PostgreSQL SQL in isolated in-memory PGlite with minimal Auth/Storage table stand-ins. It verifies grants/RLS, administrator checks, private media, publication validation, foreign references, immutable drafts/revisions, independent translations, uniqueness, optimistic concurrency, idempotency and unpublishing. Test records are visibly named `DEV TEST` and never imported into the website. This is not a substitute for hosted Supabase Auth/Storage integration testing.

`cms-api.test.mjs` verifies HTTP authentication/authorization rejection, local-only CORS, explicit publishing, stable request IDs, validation/conflict responses, and configuration failures using mocked upstream HTTP. The policy suite also connects the actual HTTP handler to PostgreSQL and verifies duplicate API requests create exactly one revision.

### Hosted development verification — 2026-10-16

- Both migrations were applied through the selected project's SQL Editor. All ten CMS tables have RLS enabled; `cms-media` is private. The CLI is not authenticated and its migration history must be reconciled before a future `db push`.
- The owner-created Auth account received CMS administrator membership after explicit owner confirmation. Email login works, open signup is disabled, anonymous Auth signup remains disabled, and email confirmation remains enabled.
- `blog-api` is deployed only in the confirmed development project with `CMS_PROJECT_REF` configured and gateway JWT verification enabled. The dashboard deployment uses a standalone `index.ts` consisting of `handler.mjs` plus the Deno entry point (without the relative import). Future CLI deployment should use the version-controlled two-file source. Unused dashboard helper files do not affect that entry point.
- Real admin UI checks passed: author/article draft creation, publication validation, API article publication, private draft isolation after publication, loading an older revision and saving a new revision, image upload, approval, unpublishing, and approval withdrawal.
- Hosted anonymous REST requests cannot read drafts/revisions. Missing/invalid API credentials return 401. Approved test media returned 200; after withdrawal, its read was denied and its metadata disappeared from anonymous results.
- The clearly labeled DEV TEST author and article are retained as drafts. The generated DEV TEST upload remains private. Final anonymous publications and approved-media queries both returned empty lists. No live content was imported.
- Eighteen automated CMS/API checks, admin TypeScript checks, production and preview builds, and seven SEO/preservation checks on each build passed. Hosted signed-in non-admin behavior and duplicate requests were verified in the local PostgreSQL/HTTP test harness, not by creating another hosted Auth account.

The development browser-safe variables are already configured in ignored `.env.local`; `.env.example` contains placeholders only. The function additionally needs `CMS_PROJECT_REF`, with `SUPABASE_URL` and `SUPABASE_ANON_KEY` supplied by Supabase. Machine-client credentials, an AI provider, scheduling, public content rendering/caches and production deployment remain outside this foundation.

The existing SEO tests cover production/preview metadata and preservation of protected source/assets. Public desktop appearance was compared with the saved baseline. The browser viewport override did not actually resize the page, so a fresh mobile visual comparison remains unverified; captures labeled mobile in ignored `.local-preview/cms-after/` must not be treated as mobile evidence. Public CSS has the identical `Cb3cimz-` build hash, and public component/asset preservation tests pass.

See the completion report for actual hosted migration, Auth, Storage and Edge verification status. A publishable key cannot apply migrations or create administrator access. If migrations are applied through the dashboard instead of CLI, reconcile migration history before a later `supabase db push`; do not blindly re-run CREATE statements. No production deployment or live content migration is authorized by this step.

## Reversal

The existing website sections are not connected to these tables. New Step 5 content routes are documented separately. Revert the Step 4 code change to remove its admin/build integration. Keep database data and uploads intact until the owner decides whether to retain or remove the development CMS. Do not drop tables or buckets to roll back a UI change. Revoke a specific administrator membership to remove access; do not expose credentials or broaden RLS as a workaround.

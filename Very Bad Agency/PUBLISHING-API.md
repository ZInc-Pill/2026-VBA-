# Development publishing API

This API is for the explicitly selected development Supabase project. No automation credential is created by migrations. Automatic publishing starts disabled. Existing website sections and Google Sheets works are not migrated by these endpoints.

The admin editor, HTTP handlers and public adapter use `supabase/functions/_shared/content-contract.mjs`. Content version 1 accepts older records without `schema_version`; new saves explicitly store `schema_version: 1`. SQL independently enforces the contract and publication requirements. Unsupported versions are rejected. Layout, classes, animation, canonical URLs, language alternates and structured-data JSON are not editable content fields.

## Routes and permissions

All paths below are relative to `/functions/v1/`. Successful writes return only entry ID, translation ID, revision ID, version and action. There is no draft-reading API.

| Method and path | Authentication | Effect |
| --- | --- | --- |
| `POST blog-api/v1/articles` | Human administrator JWT | Create an article draft; `expected_version: 0` and caller-generated entry UUID |
| `PUT blog-api/v1/articles/:id` | Human administrator JWT | Save the current article revision as a new draft |
| `POST blog-api/v1/articles/:id/publish` | Human administrator JWT | Explicitly publish the validated current draft |
| `PUT blog-api/v1/seo/:id` | Human administrator JWT | Save only SEO fields and optional social media for an existing page/article |
| Same paths under `automation-api/v1/` | Scoped automation bearer credential | The corresponding scope and entry allowlist must permit the operation |

Requests require a UUID `Idempotency-Key`, `locale: en | ka`, and the current `expected_version`. Article saves include `slug` and the complete versioned `content`. Publication additionally requires `confirm_publish: true`. SEO requests contain only `locale`, `expected_version`, `seo: {title, description, noindex}` and optional `social_media: [{id, role: 'social', alt}]` (zero or one image). Omit social media to preserve it; send an empty array to clear it. SEO updates remain drafts until a separate administrator publication action.

Use the same key and identical payload after a timeout or uncertain network result. Changed payloads with that key and stale versions return 409. Load the latest draft in the authenticated admin before resolving a version conflict. Retries do not produce duplicate revisions or publication logs. Each automation credential has a separate retry namespace. Revocation and expiry are checked before replaying any previously successful request.

## Issuing a scoped credential

Do this only from a trusted server or operator process, never browser/admin code. The server-only `createAutomationCredentialMaterial()` helper in `_shared/automation-credentials.mjs` produces a UUID, 256 random bits and the SHA-256 hash of the complete bearer credential. Store `token` directly in a server secret manager. Do not print it, return it from an HTTP response, place it in a `VITE_*` variable, or commit it. Send only `id` and `secretHash` to the registration RPC using an administrator JWT.

`cms_register_automation_credential` arguments:

| Argument | Value |
| --- | --- |
| `p_id`, `p_secret_hash` | Generated UUID and SHA-256 hexadecimal hash |
| `p_name` | A meaningful operator label |
| `p_scopes` | One or more of `article:draft`, `seo:draft`, `article:publish` |
| `p_expires_at` | Explicit expiry within one year; shorter is preferred |
| `p_allowed_entry_ids` | Optional explicit article UUID allowlist; required and nonempty for `seo:draft` |
| `p_publish_enabled` | Defaults to `false`; requires deliberate `true` plus `article:publish` to allow publishing |

For a draft authoring integration, issue `article:draft` only. For a metadata integration, issue `seo:draft` with explicit page/article IDs. Create a separate credential for explicitly configured publishing. There is no automation unpublish, media approval, user administration or arbitrary table-write scope.

Administrators can inspect nonsecret credential information through `cms_list_automation_credentials()` and revoke immediately with `cms_revoke_automation_credential(p_id)`. Revocation is irreversible; rotation means generating a new credential and revoking the old one. Removing the issuing administrator's CMS membership also disables its credentials. The credential table, hashes and internal writer have no client grants. Revision/request/publication logs record the issuing administrator and credential ID, never the token.

## Deployment and limits

The existing human `blog-api` retains `verify_jwt = true`. The separate `automation-api` has `verify_jwt = false` only because these credentials are not user JWTs; its narrow database gate authenticates every write. This separation follows Supabase's [gateway and handler authentication model](https://supabase.com/docs/guides/functions/auth-headers). Browser-origin requests to that function are rejected. No service-role client is used. Direct RPC access still enforces the same token scopes, expiry, request limits and publication validation.

Both development functions need `CMS_PROJECT_REF` set to the selected development reference. Supabase supplies `SUPABASE_URL` and its public `SUPABASE_ANON_KEY`. No automation token belongs in the receiving function environment; each calling integration stores its own token server-side. Deploy both function sources, including shared imports, only after the versioned migrations are applied. Local tests do not prove remote deployment; see the architecture guide for the verified environment status.

Development deployment on 2026-10-18: migrations 004, 005, 007, 008 and `202610180009_explicit_function_grants.sql`, plus both updated functions, are installed in `frewjafewmpgzzmgwdxe` with the gateway settings above. Migration 009 corrected inherited default function grants; all 25 live audit checks then passed, including the grant allowlist for 20 routines. Six unauthorized-request checks against the two hosted functions passed after that correction. The owner's authenticated admin session then verified hosted article draft updates, rejection of publication with private prerequisites, and successful explicit publication. A subsequent draft left the public snapshot unchanged; unpublishing and restoring the original draft completed successfully. These checks used existing DEV TEST fixtures, now returned to drafts/private media. No automation credential has been issued and no production deployment has occurred. See the [architecture guide](ARCHITECTURE-MAINTENANCE.md#verification-record) for exact coverage and remaining limitations.

HTTP input is capped at 550,000 bytes, content at 500,000 bytes, media references at 50 and content links at 100. Network and streamed-body work share a ten-second deadline. SQL checks request size independently so direct RPC callers cannot bypass the cap. Errors and logs use safe stage/code summaries without upstream bodies or credentials. Infrastructure request-rate limits and alerting should be configured for the intended production traffic before enabling external automation.

Published content and metadata are immutable revision snapshots. A saved edit cannot change a live page until publication. Published slugs remain locked even after unpublishing; redirects are a separate future workflow. Scheduling fields are storage only: no scheduler or AI provider is operational in this step.

## Local verification

`node --test scripts/cms-api.test.mjs scripts/cms-automation.test.mjs` checks HTTP authentication and errors plus real PostgreSQL execution in PGlite with emulated Auth/Storage. Cases include anonymous/non-admin/internal-write denial, protected hashes, disabled publishing defaults, scope/allowlist checks, duplicate and stale requests, translation dependencies, SEO draft isolation, immutable published identifiers, oversized input, invalid content versions, revocation and expiry. All fixtures are clearly labeled development tests and are not published to the real project.

`node --test scripts/cms-default-grants.test.mjs` reproduces inherited Supabase-style default EXECUTE grants and verifies that migration 009 leaves only the intended anonymous and authenticated routine permissions. This test and related regression checks passed separately after the original 70-test integrated run.

# SEO foundations — Step 2

Checkpoint: `checkpoint/step-2-seo-start` (`74d593f`).

## Rendering and deployment

- The existing React app still renders the visible page. There is no server rendering or framework migration.
- `src/seo/metadata.ts` supplies page metadata for both initial HTML and client-side navigation.
- `build/seo.ts` emits HTML shells for the existing `/`, `/about`, `/services`, `/works`, and `/contact` routes. Their bodies and JS/CSS assets are identical; only their metadata differs.
- All canonicals use `https://verybad.agency`. No Georgian alternates are emitted.
- Only builds with Netlify's `CONTEXT=production` emit indexable public pages. Unset, development, deploy-preview, and branch-deploy contexts emit `noindex, nofollow` and a Netlify `_headers` exclusion.
- Vite's local preview additionally sends `X-Robots-Tag: noindex, nofollow`, even when inspecting a production build.
- Netlify rewrites existing routes to their HTML shells and returns the existing not-found UI with HTTP 404 for unknown routes. Build commands, pnpm, and existing security/cache headers are preserved.
- The served sitemap is `public/sitemap.xml`; `public/robots.txt` points to its production URL. The old React sitemap component is no longer routed.
- Existing remote favicon/logo bytes were copied into `public/icons`; the protected `assets` and `src/assets` PNGs were not changed.

## Local checks (PowerShell, from this directory)

Production-mode output, without deployment:

```powershell
$env:CONTEXT = 'production'
pnpm build
$env:EXPECT_INDEXABLE = 'true'
node --test scripts/seo.test.mjs
```

Restore preview output before continuing local work:

```powershell
$env:CONTEXT = 'deploy-preview'
pnpm build
$env:EXPECT_INDEXABLE = 'false'
node --test scripts/seo.test.mjs
pnpm exec vite preview --host 127.0.0.1 --port 5173 --strictPort
```

Do not start a second server if the existing preview is already running. Rebuild, then refresh its browser tab. Restart only when Vite configuration changes.

The seven checks cover route metadata, unchanged HTML bodies, schema uniqueness, icon binaries, sitemap/robots consistency, preview exclusions, and protected source/asset preservation.

## Verified locally

- Production and preview builds and all seven checks passed.
- Direct visits to all five routes have correct titles, descriptions, canonicals, Open Graph and Twitter metadata.
- About → Contact and Home → Works → Contact → Home navigation updates metadata without duplicate organization, FAQ, favicon, or manifest records.
- Sitemap, robots, manifest, and icons return HTTP 200 with appropriate content types; unknown page returns 404.
- Desktop homepage and desktop/mobile About screenshots matched the baseline pixels. Mobile homepage had a negligible rasterization difference. References are stored locally under `.local-preview/` and are not committed.
- The compiled CSS remains `index-Cb3cimz-.css`; the navbar, homepage styles, animation/268-frame code, and protected PNGs match the checkpoint.
- Existing Google Sheets fetch failures were also observed in the browser. The fetcher and works UI were deliberately left unchanged in this SEO-only step.

## Remaining external checks

Nothing was deployed. On a future authorized Netlify deployment, check production/preview response headers, route rewrites, favicon and logo URLs, and the actual build context. Search Console inspection, sitemap processing, crawling, indexing, and Google's favicon display remain unverified. Initial metadata is now present without JavaScript; visible page content still requires React rendering.

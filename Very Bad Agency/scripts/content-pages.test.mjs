import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
const require = createRequire(import.meta.url);
const { build } = require(
  require.resolve("esbuild", { paths: [dirname(require.resolve("vite"))] }),
);
const out = resolve(".local-preview/page-tests");
mkdirSync(out, { recursive: true });
await build({
  entryPoints: ["content-pages/server.tsx"],
  outfile: out + "/server.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  jsx: "transform",
});
const { createContentHandler, PAGE_SIZE } = await import(
  pathToFileURL(out + "/server.mjs").href
);
await build({
  entryPoints: ["content-pages/blog/BlogListingPage.tsx"],
  outfile: out + "/listing-components.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  jsx: "transform",
});
const { BlogState } = await import(
  pathToFileURL(out + "/listing-components.mjs").href
);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const paragraph = (text) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const content = (title) => ({
  title,
  summary: "DEV TEST summary, not editorial content.",
  introduction: "DEV TEST introduction.",
  body: {
    type: "doc",
    content: [paragraph("DEV TEST article body present in initial HTML.")],
  },
  data: {},
  media: [],
  links: [],
  seo: {
    title: title + " | Test",
    description: "DEV TEST metadata",
    noindex: false,
  },
});
function row(n, kind = "article", locale = "en") {
  const c = content(`DEV TEST ${kind} ${n}`);
  if (kind === "article")
    c.links = [
      { id: id(1), relation: "author" },
      { id: id(2), relation: "category" },
    ];
  return {
    entry_id: id(n),
    translation_id: id(n + 1000 + (locale === "ka" ? 1000 : 0)),
    revision_id: id(n + 3000),
    kind,
    locale,
    slug: `dev-test-${n}`,
    snapshot: {
      entry_id: id(n),
      kind,
      locale,
      slug: `dev-test-${n}`,
      sort_order: n,
      content: c,
    },
    published_at: "2026-01-01T12:00:00.000Z",
    updated_at: "2026-01-02T12:00:00.000Z",
  };
}
const base = () => ({
  publications: [
    ...['home','about','services','works','contact'].map((key, i) => {
      const p = row(100 + i, 'page'); p.snapshot.content.data.page_key = 'site-seo:' + key; return p;
    }),
    row(1, "author"),
    row(2, "category"),
    ...Array.from({ length: 11 }, (_, i) => row(i + 10)),
  ],
  media: [],
});
const env = { CONTEXT: "production", CMS_PUBLIC_ENV: "production" };
const handler = (catalog = base(), options = {}) =>
  createContentHandler({ env, loadCatalog: async () => catalog, log: () => {}, ...options });
const request = (path, options) =>
  new Request("https://verybad.agency" + path, options);
const meta = (html, name) =>
  html.match(
    new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`),
  )?.[1];

test("article content, metadata, schema and real dates are in the first HTML response", async () => {
  const response = await handler()(request("/blog/dev-test-10")),
    html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /DEV TEST article body present in initial HTML/);
  assert.equal((html.match(/<h1>/g) || []).length, 1);
  assert.equal(meta(html, "robots"), "index, follow");
  assert.match(
    html,
    /rel="canonical" href="https:\/\/verybad.agency\/blog\/dev-test-10"/,
  );
  assert.equal(meta(html, "og:type"), "article");
  assert.match(html, /"@type":"BlogPosting"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /2026-01-01T12:00:00.000Z/);
  assert.doesNotMatch(html, /<script[^>]+src=/);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  for (const href of [...html.matchAll(/<link[^>]+href="([^\"]+)"/g)]
    .map((m) => m[1])
    .filter((s) => s.startsWith("/icons/") || s === "/manifest.json"))
    assert.ok(readFileSync("public" + href));
});
test("pagination uses real links, unique canonical URLs and bounded page results", async () => {
  const first = await (await handler()(request("/blog"))).text(),
    second = await (await handler()(request("/blog/page/2"))).text();
  assert.equal((first.match(/class="cp-card"/g) || []).length, PAGE_SIZE);
  assert.equal((second.match(/class="cp-card"/g) || []).length, 2);
  assert.match(first, /href="\/blog\/page\/2"/);
  assert.match(second, /rel="prev" href="\/blog"/);
  assert.match(
    second,
    /canonical" href="https:\/\/verybad.agency\/blog\/page\/2"/,
  );
  assert.notEqual(
    first.match(/<title>(.*?)<\/title>/)[1],
    second.match(/<title>(.*?)<\/title>/)[1],
  );
  assert.equal((await handler()(request("/blog/page/3"))).status, 404);
  assert.equal((await handler()(request("/blog/page/1"))).status, 308);
});
test("empty, unavailable, missing and unpublished content have honest states/statuses", async () => {
  const loading = renderToStaticMarkup(
    React.createElement(BlogState, { state: "loading", locale: "en" }),
  );
  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /Loading articles/);
  const empty = await handler({ publications: [], media: [] })(
    request("/blog"),
  );
  assert.equal(empty.status, 200);
  assert.match(await empty.text(), /No articles have been published yet/);
  assert.equal(
    (
      await handler({ publications: [], media: [] })(
        request("/blog/dev-test-10"),
      )
    ).status,
    404,
  );
  const unavailable = await handler(undefined, {
    loadCatalog: async () => {
      throw new Error("offline");
    },
  })(request("/blog"));
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.equal((await handler()(request("/blog/nonexistent"))).status, 404);
  assert.equal((await handler()(request("/ka/blog"))).status, 404);
});
test("only published translations have self canonicals and reciprocal alternates", async () => {
  const catalog = base();
  const author = row(1, "author", "ka"),
    article = row(10, "article", "ka");
  article.slug = "ტესტი";
  article.snapshot.slug = article.slug;
  article.snapshot.content.title = "DEV TEST ქართული";
  catalog.publications.push(author, article);
  const ka = await (
      await handler(catalog)(request("/ka/blog/" + encodeURIComponent("ტესტი")))
    ).text(),
    en = await (await handler(catalog)(request("/blog/dev-test-10"))).text();
  assert.match(ka, /<html lang="ka">/);
  assert.match(ka, /DEV TEST ქართული/);
  assert.match(ka, /hrefLang="en"/);
  assert.match(en, /hrefLang="ka"/);
  assert.match(
    ka,
    new RegExp(
      `canonical" href="https://verybad.agency/ka/blog/${encodeURIComponent("ტესტი")}"`,
    ),
  );
  catalog.publications = catalog.publications.filter((p) => p.locale !== "ka");
  assert.doesNotMatch(
    await (await handler(catalog)(request("/blog/dev-test-10"))).text(),
    /hrefLang="ka"/,
  );
});
test("category/filter URLs are noindex, empty categories are not generated", async () => {
  const response = await handler()(request("/blog?category=dev-test-2"));
  assert.equal(response.status, 200);
  assert.equal(meta(await response.text(), "robots"), "noindex, follow");
  assert.equal(
    (await handler()(request("/blog?category=empty-category"))).status,
    404,
  );
  assert.equal(
    meta(
      await (await handler()(request("/blog?search=something"))).text(),
      "robots",
    ),
    "noindex, follow",
  );
});
test('noindex translations and empty localized listings are omitted from hreflang',async()=>{
  const catalog=base(),translated=row(10,'article','ka');
  translated.snapshot.content.seo.noindex=true;
  catalog.publications.push(row(1,'author','ka'),translated);
  assert.doesNotMatch(await(await handler(catalog)(request('/blog/dev-test-10'))).text(),/hrefLang="ka"/);
  for(const [n,locale] of [[70,'en'],[71,'ka']]) {
    const page=row(n,'page',locale);page.snapshot.content.data.page_key='blog';catalog.publications.push(page);
  }
  assert.doesNotMatch(await(await handler(catalog)(request('/blog'))).text(),/hrefLang="ka"/);
  translated.snapshot.content.seo.noindex=false;
  assert.match(await(await handler(catalog)(request('/blog'))).text(),/hrefLang="ka"/);
  catalog.publications.find(p=>p.kind==='page'&&p.locale==='ka').snapshot.content.seo.noindex=true;
  assert.doesNotMatch(await(await handler(catalog)(request('/blog'))).text(),/hrefLang="ka"/);
});
test("sitemap contains published indexable articles, excludes unfinished/filtered pages", async () => {
  const catalog = base();
  catalog.publications.find(
    (p) => p.entry_id === id(10),
  ).snapshot.content.seo.noindex = true;
  const xml = await (await handler(catalog)(request("/sitemap.xml"))).text();
  assert.match(xml, /\/blog\/dev-test-11/);
  assert.doesNotMatch(xml, /dev-test-10|ai-video|category=|\/ka\//);
  assert.match(xml, /\/blog\/page\/2/);
  assert.doesNotMatch(
    await (
      await handler(catalog, { local: true })(request("/sitemap.xml"))
    ).text(),
    /\/blog/,
  );
});
test("AI Video has the exact five sections and only a calculator shell", async () => {
  const html = await (
    await handler(
      { publications: [], media: [] },
      { local: true },
    )(request("/ai-video"))
  ).text();
  assert.deepEqual(
    [...html.matchAll(/<section id="(ai-video-[^"]+)"/g)].map((m) => m[1]),
    [
      "ai-video-hero",
      "ai-video-works",
      "ai-video-calculator",
      "ai-video-faq",
      "ai-video-contact",
    ],
  );
  assert.match(html, /Development placeholder/);
  assert.doesNotMatch(html, /<input|<video|testimonial|estimate/i);
  assert.equal(meta(html, "robots"), "noindex, follow");
  const production = await (
    await handler({ publications: [], media: [] })(request("/ai-video"))
  ).text();
  assert.doesNotMatch(
    production,
    /Development placeholder|Reserved section shell/,
  );
});
test("AI Video reads its own ordered collection and leaves portfolio works separate", async () => {
  const catalog = base(),
    page = row(70, "page"),
    video = row(71, "video"),
    unrelated = row(72, "video"),
    work = row(73, "work"),
    faq = row(74, "faq");
  page.snapshot.content.data = {
    page_key: "ai-video",
    cta_label: "DEV TEST CTA",
    cta_url: "/contact",
  };
  video.snapshot.content.data = {
    collection_key: "ai-video",
    media_url: "https://example.com/verified-test.mp4",
  };
  unrelated.snapshot.content.data = {
    collection_key: "different-collection",
    media_url: "https://example.com/other.mp4",
  };
  faq.snapshot.content.data = { page_key: "ai-video" };
  catalog.publications.push(page, video, unrelated, work, faq);
  const html = await (await handler(catalog)(request("/ai-video"))).text();
  assert.match(html, /verified-test.mp4/);
  assert.doesNotMatch(html, /other.mp4|DEV TEST work 73/);
  assert.match(html, /DEV TEST CTA/);
  assert.match(html, /<summary>DEV TEST faq 74/);
});
test("rich text escapes injection, validates URLs, renders approved images and tables", async () => {
  const catalog = base(),
    article = catalog.publications.find((p) => p.entry_id === id(10)),
    c = article.snapshot.content;
  catalog.media = [
    {
      id: id(99),
      path: "test.png",
      approved: true,
      mime_type: "image/png",
      width: 640,
      height: 360,
    },
  ];
  c.media = [{ id: id(99), role: "hero", alt: "DEV TEST image" }];
  c.show_toc = true;
  c.cover_caption = "DEV TEST caption";
  c.body = {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "DEV TEST section" }],
      },
      paragraph("<script>alert(1)</script>"),
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Unsafe link",
            marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
          },
        ],
      },
      {
        type: "image",
        attrs: {
          mediaId: id(99),
          src: "https://unapproved.example/image.png",
          caption: "Inline caption",
        },
      },
      {
        type: "table",
        attrs: { caption: "DEV TEST table" },
        content: [
          {
            type: "tableRow",
            content: [
              { type: "tableHeader", content: [paragraph("Heading")] },
              { type: "tableCell", content: [paragraph("Value")] },
            ],
          },
        ],
      },
    ],
  };
  const html = await (
    await handler(catalog)(request("/blog/dev-test-10"))
  ).text();
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(
    html,
    /href="javascript:|unapproved.example|<script>alert/,
  );
  assert.match(html, /<table>/);
  assert.match(html, /width="640" height="360"/);
  assert.match(html, /href="#section-1"/);
  assert.match(html, /id="section-1"/);
  assert.match(html, /loading="lazy"/);
  if (process.env.WRITE_PAGE_FIXTURES === "1")
    writeFileSync(out + "/article.html", html);
});
test("fresh requests never reuse persistent snapshots; no body on HEAD", async () => {
  let calls = 0;
  const handle = handler(undefined, {
    loadCatalog: async () => {
      calls++;
      return base();
    },
  });
  await handle(request("/blog"));
  await handle(request("/blog"));
  assert.equal(calls, 2);
  const head = await handle(request("/blog", { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});
test("anonymous CMS adapter never requests draft tables or forwards visitor authorization", async () => {
  const calls = [];
  const handle = createContentHandler({
    env: {
      CMS_PUBLIC_PROJECT_REF: "devtest",
      CMS_PUBLIC_URL: "https://devtest.supabase.co",
      CMS_PUBLIC_KEY: "sb_publishable_test",
    },
    fetcher: async (url, options) => {
      calls.push({ url, options });
      return Response.json({publications:[],media:[],listing:{count:0,indexable_count:0,has_listing:true,categories:[]}});
    },
  });
  await handle(
    request("/blog", {
      headers: {
        Authorization: "Bearer PRIVATE_VISITOR_TOKEN",
        Cookie: "secret",
      },
    }),
  );
  assert.equal(calls.length, 1);
  assert.ok(calls.every((c) => c.url.endsWith('/rpc/cms_public_route')));
  assert.deepEqual(JSON.parse(calls[0].options.body), {p_route:'blog',p_locale:'en',p_slug:'',p_page:1,p_category:''});
  assert.equal(calls[0].options.cache,'no-store');
  assert.ok(
    calls.every(
      (c) =>
        !c.url.includes("cms_translations") &&
        !c.options.headers.Authorization &&
        !c.options.headers.Cookie,
    ),
  );
});
test('sitemap uses CMS indexing settings and refuses missing baseline SEO records',async()=>{
  const catalog=base();
  catalog.publications.find(p=>p.snapshot.content.data.page_key==='site-seo:works').snapshot.content.seo.noindex=true;
  let response=await handler(catalog)(request('/sitemap.xml'));
  assert.equal(response.status,200);
  assert.doesNotMatch(await response.text(),/\/works<\/loc>/);
  catalog.publications=catalog.publications.filter(p=>p.snapshot.content.data.page_key!=='site-seo:about');
  response=await handler(catalog)(request('/sitemap.xml'));
  assert.equal(response.status,503);
});
test('public failures produce bounded redacted diagnostics, never error bodies or request secrets',async()=>{
  const logs=[];
  const response=await createContentHandler({env:{CMS_PUBLIC_PROJECT_REF:'devtest',CMS_PUBLIC_URL:'https://devtest.supabase.co',CMS_PUBLIC_KEY:'sb_publishable_test'},
    fetcher:async()=>new Response('PRIVATE_UPSTREAM_BODY',{status:503}),log:event=>logs.push(event) })(request('/blog?secret=PRIVATE_QUERY',{headers:{Authorization:'Bearer PRIVATE_TOKEN'}}));
  assert.equal(response.status,503);
  assert.equal(logs.length,1);
  assert.deepEqual(logs[0],{event:'cms_public_render_failed',route:'blog',locale:'en',code:'upstream',status:503});
  assert.doesNotMatch(JSON.stringify(logs)+await response.text(),/PRIVATE_/);
});
test('compact sitemap batches retry a publication change and never combine generations',async()=>{
  const compact=p=>({translation_id:p.translation_id,entry_id:p.entry_id,kind:p.kind,locale:p.locale,slug:p.slug,
    updated_at:p.updated_at,page_key:p.snapshot.content.data.page_key||null,noindex:p.snapshot.content.seo.noindex});
  const records=[...base().publications.filter(p=>p.kind==='page'),...Array.from({length:501},(_,i)=>row(5000+i))]
    .map(compact).sort((a,b)=>a.translation_id.localeCompare(b.translation_id));
  const calls=[];
  const handle=createContentHandler({env:{...env,CMS_PUBLIC_PROJECT_REF:'devtest',CMS_PUBLIC_URL:'https://devtest.supabase.co',CMS_PUBLIC_KEY:'sb_publishable_test'},log:()=>{},
    fetcher:async(url,options)=>{
      assert.ok(url.endsWith('/rpc/cms_public_sitemap'));
      const body=JSON.parse(options.body);calls.push(body);
      const selected=records.filter(r=>!body.p_after||r.translation_id>body.p_after).slice(0,body.p_limit);
      return Response.json({fingerprint:(calls.length===1?'a':'b').repeat(32),records:selected});
    }});
  const response=await handle(request('/sitemap.xml')),xml=await response.text();
  assert.equal(response.status,200);
  assert.equal(calls.length,4);
  assert.equal(calls[0].p_after,null);assert.equal(calls[2].p_after,null);
  assert.equal((xml.match(/\/blog\/dev-test-/g)||[]).length,501);
  assert.match(xml,/\/blog\/page\/56<\/loc>/);
  assert.equal(new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])).size,(xml.match(/<loc>/g)||[]).length);
});
test('invalid versioned published content fails closed before public rendering',async()=>{
  const p=row(10);p.snapshot.content.schema_version=999;
  const response=await createContentHandler({env:{CMS_PUBLIC_PROJECT_REF:'devtest',CMS_PUBLIC_URL:'https://devtest.supabase.co',CMS_PUBLIC_KEY:'sb_publishable_test'},log:()=>{},
    fetcher:async()=>Response.json({publications:[p],media:[],listing:null})})(request('/blog/dev-test-10'));
  assert.equal(response.status,503);
  assert.doesNotMatch(await response.text(),/DEV TEST article 10/);
});
test("unapproved media returns 404 without a storage request", async () => {
  const calls = [];
  const handle = createContentHandler({
    env: {
      CMS_PUBLIC_PROJECT_REF: "devtest",
      CMS_PUBLIC_URL: "https://devtest.supabase.co",
      CMS_PUBLIC_KEY: "sb_publishable_test",
    },
    fetcher: async (url) => {
      calls.push(url);
      return Response.json([]);
    },
  });
  assert.equal((await handle(request("/cms-media/" + id(99)))).status, 404);
  assert.equal(calls.length, 1);
});
if (process.env.WRITE_PAGE_FIXTURES === "1") {
  writeFileSync(
    out + "/listing.html",
    await (await handler()(request("/blog"))).text(),
  );
  writeFileSync(
    out + "/error.html",
    await (
      await handler(undefined, {
        loadCatalog: async () => {
          throw Error();
        },
      })(request("/blog"))
    ).text(),
  );
  writeFileSync(
    out + "/content-pages.css",
    readFileSync("content-pages/styles.css"),
  );
}

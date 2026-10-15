import React, { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Article, PageMeta } from "./types";
import { absolute, blogPath, ORIGIN } from "./urls";
import { organization } from "../src/seo/metadata";
import { labels } from "./ui";
import { PageFrame } from "./shared/PageFrame";

export function articleSchema(article: Article): object[] {
  return [
    organization,
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${absolute(article.url)}#article`,
      mainEntityOfPage: absolute(article.url),
      headline: article.title,
      description: article.summary,
      inLanguage: article.locale,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      author: article.authors.map((a) => ({
        "@type": "Person",
        name: a.name,
        url: a.url || `${absolute(article.url)}#author-${a.id}`,
      })),
      publisher: { "@id": `${ORIGIN}/#organization` },
      ...(article.cover ? { image: [absolute(article.cover.src)] } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: labels(article.locale).blog,
          item: absolute(blogPath(article.locale)),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: article.title,
          item: absolute(article.url),
        },
      ],
    },
  ];
}
export function renderDocument(meta: PageMeta, body: ReactNode): string {
  const social = meta.social;
  const json = JSON.stringify(meta.schema || [])
    .replace(/</g, "\\u003c")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return (
    "<!doctype html>" +
    renderToStaticMarkup(
      <html lang={meta.locale}>
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{meta.title}</title>
          <meta name="description" content={meta.description} />
          <meta
            name="robots"
            content={meta.indexable ? "index, follow" : "noindex, follow"}
          />
          {meta.canonical && (
            <link rel="canonical" href={absolute(meta.canonical)} />
          )}
          {(meta.alternates || []).map((a) => (
            <link
              key={a.locale}
              rel="alternate"
              hrefLang={a.locale}
              href={absolute(a.url)}
            />
          ))}
          <meta property="og:title" content={meta.title} />
          <meta property="og:description" content={meta.description} />
          <meta
            property="og:type"
            content={meta.article ? "article" : "website"}
          />
          <meta property="og:site_name" content="Very Bad Agency" />
          <meta
            property="og:locale"
            content={meta.locale === "ka" ? "ka_GE" : "en_US"}
          />
          {meta.canonical && (
            <meta property="og:url" content={absolute(meta.canonical)} />
          )}
          {social && (
            <>
              <meta property="og:image" content={absolute(social.src)} />
              <meta property="og:image:alt" content={social.alt} />
              <meta property="og:image:width" content={String(social.width)} />
              <meta
                property="og:image:height"
                content={String(social.height)}
              />
            </>
          )}
          <meta
            name="twitter:card"
            content={social ? "summary_large_image" : "summary"}
          />
          <meta name="twitter:title" content={meta.title} />
          <meta name="twitter:description" content={meta.description} />
          {social && (
            <>
              <meta name="twitter:image" content={absolute(social.src)} />
              <meta name="twitter:image:alt" content={social.alt} />
            </>
          )}
          {meta.article && (
            <>
              <meta
                property="article:published_time"
                content={meta.article.publishedAt}
              />
              <meta
                property="article:modified_time"
                content={meta.article.updatedAt}
              />
            </>
          )}
          <link rel="icon" href="/icons/favicon.ico" sizes="any" />
          <link
            rel="apple-touch-icon"
            sizes="180x180"
            href="/icons/logo-180.png"
          />
          <link rel="manifest" href="/manifest.json" />
          <link rel="stylesheet" href="/content-pages.css" />
          {!!meta.schema?.length && (
            <script
              id="cp-schema"
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: json }}
            />
          )}
        </head>
        <body className="cp-document">
          <PageFrame locale={meta.locale} alternates={meta.alternates}>
            {body}
          </PageFrame>
        </body>
      </html>,
    )
  );
}
export const xmlEscape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );

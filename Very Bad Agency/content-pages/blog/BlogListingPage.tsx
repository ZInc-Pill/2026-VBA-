import React from "react";
import type { Article, Category, Locale } from "../types";
import { labels } from "../ui";
import { listingPath } from "../urls";
import { ArticleCard } from "./ArticleCard";
import { Pagination } from "./Pagination";
export function BlogState({
  state,
  locale,
}: {
  state: "loading" | "empty" | "error";
  locale: Locale;
}) {
  return (
    <p
      className="cp-state"
      role={state === "error" ? "alert" : "status"}
      aria-busy={state === "loading"}
    >
      {labels(locale)[state]}
    </p>
  );
}
export function BlogListingPage({
  locale,
  heading,
  introduction,
  articles,
  categories,
  page,
  total,
  category,
  state,
}: {
  locale: Locale;
  heading?: string;
  introduction?: string;
  articles: Article[];
  categories: Category[];
  page: number;
  total: number;
  category?: string;
  state?: "loading" | "empty" | "error";
}) {
  const text = labels(locale);
  return (
    <section className="cp-section">
      <header>
        <h1>{heading || text.blog}</h1>
        {introduction && <p>{introduction}</p>}
      </header>
      {categories.length > 0 && (
        <nav className="cp-categories" aria-label={text.categories}>
          <a
            href={listingPath(locale)}
            aria-current={!category ? "page" : undefined}
          >
            {text.all}
          </a>
          {categories.map((c) => (
            <a
              key={c.id}
              href={listingPath(locale, 1, c.slug)}
              aria-current={category === c.slug ? "page" : undefined}
            >
              {c.title}
            </a>
          ))}
        </nav>
      )}
      {state ? (
        <BlogState state={state} locale={locale} />
      ) : (
        <div className="cp-grid">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      )}
      <Pagination
        locale={locale}
        page={page}
        total={total}
        category={category}
      />
    </section>
  );
}

import React from "react";
import type { Article } from "../types";
import { labels } from "../ui";
export function ArticleHeader({ article }: { article: Article }) {
  const text = labels(article.locale),
    date = (value: string) =>
      new Intl.DateTimeFormat(article.locale === "ka" ? "ka-GE" : "en-GB", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(value));
  return (
    <header className="cp-article-header">
      <h1>{article.title}</h1>
      <p>{article.introduction}</p>
      <p>
        {article.authors.map((a, i) => (
          <React.Fragment key={a.id}>
            {i > 0 ? ", " : ""}
            <a href={`#author-${a.id}`}>{a.name}</a>
          </React.Fragment>
        ))}
      </p>
      <p>
        {text.published}:{" "}
        <time dateTime={article.publishedAt}>{date(article.publishedAt)}</time>
        {article.updatedAt !== article.publishedAt && (
          <>
            {" "}
            · {text.updated}:{" "}
            <time dateTime={article.updatedAt}>{date(article.updatedAt)}</time>
          </>
        )}
      </p>
      {article.categories.length > 0 && (
        <p>{article.categories.map((c) => c.title).join(" · ")}</p>
      )}
    </header>
  );
}

import React from "react";
import type { Article } from "../types";
import { ContentImage } from "../shared/RichTextBody";
export function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="cp-card">
      {article.cover && <ContentImage picture={article.cover} />}
      <h2>
        <a href={article.url}>{article.title}</a>
      </h2>
      <p>{article.summary}</p>
      <p>
        {article.authors.map((a) => a.name).join(", ")} ·{" "}
        <time dateTime={article.publishedAt}>
          {new Intl.DateTimeFormat(
            article.locale === "ka" ? "ka-GE" : "en-GB",
            { dateStyle: "long", timeZone: "UTC" },
          ).format(new Date(article.publishedAt))}
        </time>
      </p>
      {article.categories.length > 0 && (
        <p>{article.categories.map((c) => c.title).join(" · ")}</p>
      )}
    </article>
  );
}

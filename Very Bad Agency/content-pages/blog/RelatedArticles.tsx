import React from "react";
import type { Article } from "../types";
import { labels } from "../ui";
export function RelatedArticles({
  article,
  related,
}: {
  article: Article;
  related: Article[];
}) {
  return related.length ? (
    <section className="cp-related">
      <h2>{labels(article.locale).related}</h2>
      <ul>
        {related.map((a) => (
          <li key={a.id}>
            <a href={a.url}>{a.title}</a>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
}

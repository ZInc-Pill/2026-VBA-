import React from "react";
import type { Article } from "../types";
import { labels } from "../ui";
export function ArticleSources({ article }: { article: Article }) {
  return article.sources.length ? (
    <section className="cp-sources">
      <h2>{labels(article.locale).sources}</h2>
      <ul>
        {article.sources.map((s, i) => (
          <li key={`${s.url}-${i}`}>
            <a href={s.url}>{s.label}</a>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
}

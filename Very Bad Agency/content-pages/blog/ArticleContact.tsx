import React from "react";
import type { Article } from "../types";
import { labels } from "../ui";
export function ArticleContact({ article }: { article: Article }) {
  return (
    <aside className="cp-contact">
      <h2>{labels(article.locale).contact}</h2>
      <a
        href={`mailto:lab@verybad.agency?subject=${encodeURIComponent(article.title)}`}
      >
        {labels(article.locale).contactLink}
      </a>
    </aside>
  );
}

import React from "react";
import type { Article } from "../types";
import { collectHeadings } from "../shared/RichTextBody";
import { labels } from "../ui";
export function TableOfContents({ article }: { article: Article }) {
  const headings = collectHeadings(article.body);
  if (!article.showToc || !headings.length) return null;
  return (
    <nav className="cp-toc" aria-label={labels(article.locale).contents}>
      <h2>{labels(article.locale).contents}</h2>
      <ol>
        {headings.map((h) => (
          <li key={h.id} data-level={h.level}>
            <a href={`#${h.id}`}>{h.title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

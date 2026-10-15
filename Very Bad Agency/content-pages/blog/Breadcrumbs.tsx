import React from "react";
import type { Article } from "../types";
import { blogPath } from "../urls";
import { labels } from "../ui";
export function Breadcrumbs({ article }: { article: Article }) {
  return (
    <nav className="cp-breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <a href={blogPath(article.locale)}>{labels(article.locale).blog}</a>
        </li>
        <li aria-current="page">{article.title}</li>
      </ol>
    </nav>
  );
}

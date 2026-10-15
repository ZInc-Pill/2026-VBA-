import React from "react";
import type { Article } from "../types";
import { Breadcrumbs } from "./Breadcrumbs";
import { ArticleHeader } from "./ArticleHeader";
import { ArticleCover } from "./ArticleCover";
import { TableOfContents } from "./TableOfContents";
import { ArticleBody } from "./ArticleBody";
import { AuthorInformation } from "./AuthorInformation";
import { ArticleSources } from "./ArticleSources";
import { RelatedArticles } from "./RelatedArticles";
import { ArticleContact } from "./ArticleContact";
export function ArticlePage({
  article,
  related,
}: {
  article: Article;
  related: Article[];
}) {
  return (
    <div className="cp-section">
      <Breadcrumbs article={article} />
      <article>
        <ArticleHeader article={article} />
        <ArticleCover picture={article.cover} />
        <TableOfContents article={article} />
        <ArticleBody article={article} />
        <AuthorInformation article={article} />
        <ArticleSources article={article} />
      </article>
      <RelatedArticles article={article} related={related} />
      <ArticleContact article={article} />
    </div>
  );
}

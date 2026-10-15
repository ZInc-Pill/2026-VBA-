import React from "react";
import type { Article } from "../types";
import { RichTextBody } from "../shared/RichTextBody";
export function ArticleBody({ article }: { article: Article }) {
  return <RichTextBody body={article.body} media={article.media} />;
}

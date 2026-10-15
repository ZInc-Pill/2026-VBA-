import React from "react";
import type { Article } from "../types";
import { RichTextBody } from "../shared/RichTextBody";
import { labels } from "../ui";
export function AuthorInformation({ article }: { article: Article }) {
  return (
    <section className="cp-authors">
      <h2>{labels(article.locale).author}</h2>
      {article.authors.map((a) => (
        <section key={a.id} id={`author-${a.id}`}>
          <h3>{a.url ? <a href={a.url}>{a.name}</a> : a.name}</h3>
          <RichTextBody body={a.body} headingPrefix={`author-${a.id}-`} />
        </section>
      ))}
    </section>
  );
}

import React from "react";
import type { LandingContent, Locale } from "../types";
import { RichTextBody } from "../shared/RichTextBody";
export function FaqSection({
  content,
  locale,
}: {
  content: LandingContent;
  locale: Locale;
}) {
  return (
    <section
      id="ai-video-faq"
      className="cp-section"
      aria-labelledby="ai-video-faq-title"
    >
      <h2 id="ai-video-faq-title">
        {locale === "ka" ? "ხშირად დასმული კითხვები" : "FAQ"}
      </h2>
      {content.development && !content.faqs.length && (
        <p className="cp-placeholder">
          Development placeholder — questions and answers await approved
          content.
        </p>
      )}
      {content.faqs.map((f) => (
        <details key={f.id}>
          <summary>{f.question}</summary>
          <RichTextBody body={f.answer} headingPrefix={`faq-${f.id}-`} />
        </details>
      ))}
    </section>
  );
}

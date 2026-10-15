import React from "react";
import type { LandingContent, Locale } from "../types";
import { labels } from "../ui";
export function ContactSection({
  content,
  locale,
}: {
  content: LandingContent;
  locale: Locale;
}) {
  return (
    <section id="ai-video-contact" className="cp-section">
      <h2>{content.contact?.heading || labels(locale).contact}</h2>
      {content.contact?.text && <p>{content.contact.text}</p>}
      <a href="mailto:lab@verybad.agency">lab@verybad.agency</a>
      {locale === "en" && (
        <p>
          <a href="https://cal.com/verybadagency">Schedule a meeting</a>
        </p>
      )}
    </section>
  );
}

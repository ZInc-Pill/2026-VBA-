import React from "react";
import type { LandingContent } from "../types";
import { ContentImage } from "../shared/RichTextBody";
export function HeroSection({ content }: { content: LandingContent }) {
  return (
    <section id="ai-video-hero" className="cp-section">
      <h1>{content.heading || "AI Video"}</h1>
      {content.description && <p>{content.description}</p>}
      {content.development && !content.heading && (
        <p className="cp-placeholder">
          Development placeholder — heading, description, media and primary CTA
          await content and design.
        </p>
      )}
      {content.hero && <ContentImage picture={content.hero} priority />}
      {content.cta && (
        <a className="cp-cta" href={content.cta.url}>
          {content.cta.label}
        </a>
      )}
    </section>
  );
}

import React from "react";
import type { LandingContent, Locale } from "../types";
import { labels } from "../ui";
export function WorksSection({
  content,
  locale,
}: {
  content: LandingContent;
  locale: Locale;
}) {
  return (
    <section
      id="ai-video-works"
      className="cp-section"
      aria-labelledby="ai-video-works-title"
    >
      <h2 id="ai-video-works-title">
        {locale === "ka" ? "ვიდეოები" : "Works"}
      </h2>
      {content.development && !content.videos.length && (
        <p className="cp-placeholder">
          Development placeholder — the separate AI Video gallery has no
          published videos.
        </p>
      )}
      <div className="cp-grid">
        {content.videos.map((v) => (
          <article key={v.id}>
            <video
              controls
              preload="none"
              poster={v.poster?.src}
              width={v.poster?.width || 1280}
              height={v.poster?.height || 720}
              aria-label={v.title}
            >
              <source src={v.url} />
              {v.captions && (
                <track
                  kind="captions"
                  src={v.captions}
                  srcLang={locale}
                  label={locale === "en" ? "English" : "ქართული"}
                />
              )}
              <a href={v.url}>{v.title}</a>
            </video>
            <h3>{v.title}</h3>
            <p>{v.description}</p>
            {v.categories.length > 0 && (
              <p>{v.categories.map((c) => c.title).join(" · ")}</p>
            )}
            {v.transcript && (
              <details>
                <summary>{labels(locale).transcript}</summary>
                <p>{v.transcript}</p>
              </details>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

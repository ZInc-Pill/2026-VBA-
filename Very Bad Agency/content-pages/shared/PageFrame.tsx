import React, { type ReactNode } from "react";
import type { Locale } from "../types";
import { labels } from "../ui";
export function PageFrame({
  locale,
  children,
  alternates = [],
}: {
  locale: Locale;
  children: ReactNode;
  alternates?: { locale: Locale; url: string }[];
}) {
  const text = labels(locale);
  return (
    <div className="cp-page">
      <a className="cp-skip" href="#main-content">
        {text.skip}
      </a>
      <header className="cp-header">
        <a href="/">Very Bad Agency</a>
        {alternates.length > 1 && (
          <nav aria-label={text.languages}>
            {alternates.map((a) => (
              <a
                key={a.locale}
                href={a.url}
                hrefLang={a.locale}
                lang={a.locale}
                aria-current={a.locale === locale ? "page" : undefined}
              >
                {a.locale === "en" ? "English" : "ქართული"}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main id="main-content">{children}</main>
    </div>
  );
}

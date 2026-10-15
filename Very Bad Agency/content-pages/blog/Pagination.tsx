import React from "react";
import type { Locale } from "../types";
import { listingPath } from "../urls";
import { labels } from "../ui";
export function Pagination({
  locale,
  page,
  total,
  category,
}: {
  locale: Locale;
  page: number;
  total: number;
  category?: string;
}) {
  if (total < 2) return null;
  const text = labels(locale),
    numbers = [
      ...new Set([
        1,
        ...Array.from({ length: 5 }, (_, i) => page + i - 2),
        total,
      ]),
    ]
      .filter((p) => p > 0 && p <= total)
      .sort((a, b) => a - b);
  return (
    <nav className="cp-pagination" aria-label={text.page}>
      {page > 1 && (
        <a rel="prev" href={listingPath(locale, page - 1, category)}>
          {text.previous}
        </a>
      )}
      {numbers.map((p) => (
        <a
          key={p}
          aria-current={p === page ? "page" : undefined}
          href={listingPath(locale, p, category)}
          aria-label={`${text.page} ${p}`}
        >
          {p}
        </a>
      ))}
      {page < total && (
        <a rel="next" href={listingPath(locale, page + 1, category)}>
          {text.next}
        </a>
      )}
    </nav>
  );
}

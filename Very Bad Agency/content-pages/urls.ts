export const ORIGIN = "https://verybad.agency";
export const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const SLUG = /^[a-z0-9ა-ჰ]+(?:-[a-z0-9ა-ჰ]+)*$/u;
export function safeUrl(value: unknown, internal = true): string | undefined {
  if (typeof value !== "string" || /[\s\\\u0000-\u001f\u007f]/u.test(value))
    return;
  if (internal && /^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch {
    /* Invalid URLs are omitted. */
  }
}
export const blogPath = (locale: "en" | "ka") =>
  locale === "ka" ? "/ka/blog" : "/blog";
export const articlePath = (locale: "en" | "ka", slug: string) =>
  `${blogPath(locale)}/${encodeURIComponent(slug)}`;
export const listingPath = (locale: "en" | "ka", page = 1, category?: string) =>
  `${blogPath(locale)}${page > 1 ? `/page/${page}` : ""}${category ? `?category=${encodeURIComponent(category)}` : ""}`;
export const mediaPath = (id: string) =>
  UUID.test(id) ? `/cms-media/${id}` : "";
export const absolute = (path: string) => `${ORIGIN}${path}`;

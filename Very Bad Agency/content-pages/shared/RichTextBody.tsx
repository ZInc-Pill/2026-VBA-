import React, { type ReactNode } from "react";
import type { DocumentNode, Picture } from "../types";
import { safeUrl } from "../urls";

export type Heading = { id: string; title: string; level: number };
export const nodeText = (n: DocumentNode): string =>
  n.type === "text" ? n.text || "" : (n.content || []).map(nodeText).join("");
export function collectHeadings(body: DocumentNode): Heading[] {
  const headings: Heading[] = [];
  const visit = (n: DocumentNode, depth = 0) => {
    if (depth > 30) return;
    if (n.type === "heading" && nodeText(n).trim())
      headings.push({
        id: `section-${headings.length + 1}`,
        title: nodeText(n),
        level: n.attrs?.level === 3 ? 3 : 2,
      });
    (n.content || []).forEach((c) => visit(c, depth + 1));
  };
  visit(body);
  return headings;
}
export function ContentImage({
  picture,
  priority = false,
}: {
  picture: Picture;
  priority?: boolean;
}) {
  return (
    <figure className="cp-image">
      <img
        src={picture.src}
        alt={picture.alt}
        width={picture.width}
        height={picture.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
      {picture.caption && <figcaption>{picture.caption}</figcaption>}
    </figure>
  );
}
export function RichTextBody({
  body,
  media = {},
  headingPrefix = "",
}: {
  body: DocumentNode;
  media?: Record<string, Picture>;
  headingPrefix?: string;
}) {
  let heading = 0,
    count = 0;
  const render = (n: DocumentNode, key: string, depth = 0): ReactNode => {
    if (!n || depth > 30 || ++count > 20000) return null;
    const children = (n.content || []).map((c, i) =>
      render(c, `${key}-${i}`, depth + 1),
    );
    if (n.type === "text") {
      let text: ReactNode = n.text || "";
      for (const m of n.marks || []) {
        if (m.type === "bold") text = <strong>{text}</strong>;
        else if (m.type === "italic") text = <em>{text}</em>;
        else if (m.type === "strike") text = <s>{text}</s>;
        else if (m.type === "link") {
          const href = safeUrl(m.attrs?.href);
          if (href)
            text = (
              <a
                href={href}
                rel={
                  href.startsWith("https:") ? "noopener noreferrer" : undefined
                }
              >
                {text}
              </a>
            );
        }
      }
      return <React.Fragment key={key}>{text}</React.Fragment>;
    }
    switch (n.type) {
      case "doc":
        return <React.Fragment key={key}>{children}</React.Fragment>;
      case "paragraph":
        return <p key={key}>{children}</p>;
      case "heading": {
        const id = nodeText(n).trim()
          ? `${headingPrefix}section-${++heading}`
          : undefined;
        return n.attrs?.level === 3 ? (
          <h3 key={key} id={id}>
            {children}
          </h3>
        ) : (
          <h2 key={key} id={id}>
            {children}
          </h2>
        );
      }
      case "bulletList":
        return <ul key={key}>{children}</ul>;
      case "orderedList":
        return (
          <ol
            key={key}
            start={
              Number.isInteger(n.attrs?.start)
                ? Number(n.attrs?.start)
                : undefined
            }
          >
            {children}
          </ol>
        );
      case "listItem":
        return <li key={key}>{children}</li>;
      case "blockquote":
        return <blockquote key={key}>{children}</blockquote>;
      case "hardBreak":
        return <br key={key} />;
      case "horizontalRule":
        return <hr key={key} />;
      case "image": {
        const picture = media[String(n.attrs?.mediaId)];
        return picture ? (
          <ContentImage
            key={key}
            picture={{
              ...picture,
              caption:
                typeof n.attrs?.caption === "string"
                  ? n.attrs.caption
                  : undefined,
            }}
          />
        ) : null;
      }
      case "table":
        return (
          <div
            key={key}
            className="cp-table"
            role="region"
            aria-label={
              typeof n.attrs?.caption === "string" ? n.attrs.caption : "Table"
            }
            tabIndex={0}
          >
            <table>
              {typeof n.attrs?.caption === "string" && (
                <caption>{n.attrs.caption}</caption>
              )}
              <tbody>{children}</tbody>
            </table>
          </div>
        );
      case "tableRow":
        return <tr key={key}>{children}</tr>;
      case "tableHeader":
        return (
          <th key={key} scope="col">
            {children}
          </th>
        );
      case "tableCell":
        return <td key={key}>{children}</td>;
      default:
        return null; // Never spread CMS attributes or render arbitrary HTML.
    }
  };
  return <div className="cp-richtext">{render(body, "body")}</div>;
}

import { Node } from "@tiptap/core";

// Deliberately small schema: no HTML source, inline styles or arbitrary remote image URLs.
export const CmsImage = Node.create({
  name: "image",
  group: "block",
  atom: true,
  addAttributes() {
    return { mediaId: { default: "" }, caption: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "figure[data-cms-image]" }];
  },
  renderHTML({ node }) {
    return [
      "figure",
      { "data-cms-image": node.attrs.mediaId },
      [
        "figcaption",
        {},
        node.attrs.caption || "CMS image — see media selection below",
      ],
    ];
  },
});
export const CmsTable = Node.create({
  name: "table",
  group: "block",
  content: "tableRow+",
  isolating: true,
  addAttributes() {
    return { caption: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "table" }];
  },
  renderHTML({ node }) {
    return ["table", {}, ["caption", {}, node.attrs.caption], ["tbody", {}, 0]];
  },
});
export const CmsTableRow = Node.create({
  name: "tableRow",
  content: "(tableCell | tableHeader)+",
  parseHTML() {
    return [{ tag: "tr" }];
  },
  renderHTML() {
    return ["tr", {}, 0];
  },
});
export const CmsTableCell = Node.create({
  name: "tableCell",
  content: "paragraph+",
  isolating: true,
  parseHTML() {
    return [{ tag: "td" }];
  },
  renderHTML() {
    return ["td", {}, 0];
  },
});
export const CmsTableHeader = Node.create({
  name: "tableHeader",
  content: "paragraph+",
  isolating: true,
  parseHTML() {
    return [{ tag: "th" }];
  },
  renderHTML() {
    return ["th", { scope: "col" }, 0];
  },
});

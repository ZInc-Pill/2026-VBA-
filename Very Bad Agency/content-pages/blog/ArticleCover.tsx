import React from "react";
import type { Picture } from "../types";
import { ContentImage } from "../shared/RichTextBody";
export function ArticleCover({ picture }: { picture?: Picture }) {
  return picture ? <ContentImage picture={picture} priority /> : null;
}

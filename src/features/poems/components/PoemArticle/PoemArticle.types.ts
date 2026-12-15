import type { Poem } from "../../model/poem.types";
import type { PoemAuthorLineProps } from "../PoemAuthorLine/PoemAuthorLine.types";

export interface PoemArticleProps {
  readonly poem: Poem;
  /** The author line under the title; the public page passes it, the owner's pages pass nothing (design D6). */
  readonly author?: PoemAuthorLineProps;
}

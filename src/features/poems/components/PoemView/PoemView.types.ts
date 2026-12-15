import type { Poem, PoemGenreName } from "../../model/poem.types";
import type { PoemAuthorLineProps } from "../PoemAuthorLine/PoemAuthorLine.types";

export interface PoemViewProps {
  readonly poem: Poem;
  /** The footer's genre line, read by the page from the current Contentful list; `none` leaves it out. */
  readonly genre: PoemGenreName;
  /** The line under the title naming the author; only the public page passes it, the owner's pages pass nothing. */
  readonly author?: PoemAuthorLineProps;
}

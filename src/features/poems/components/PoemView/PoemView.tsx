import Image from "next/image";

import { CONTENT_LANG, IMAGE_QUALITY } from "@/shared/config/constants";
import { isUnoptimizableImage } from "@/shared/lib/image-file/is-unoptimizable-image";
import { MarkdownText } from "@/shared/ui";

import { formatPublishedDate } from "../../model/format-published-date";
import { getHeldBoxStyle } from "../../model/illustration-box";
import { ILLUSTRATION_HEIGHT, ILLUSTRATION_SIZES, ILLUSTRATION_WIDTH } from "../../model/poem.constants";
import { formatGenreLine, getIllustrationAlt } from "../../model/poems-messages";

import { PoemAuthorLine } from "../PoemAuthorLine/PoemAuthorLine";

import type { PoemViewProps } from "./PoemView.types";

// `max-h-[80vh]` repeats ILLUSTRATION_MAX_HEIGHT_VH: Tailwind cannot read a constant, so change both together.
const UNSIZED_CLASS_NAME =
  "self-start aspect-[auto_16/9] h-auto max-h-[80vh] w-auto max-w-full rounded-2xl object-contain";

// The held box (`getHeldBoxStyle`) sets the ratio and the width, which already stays within the viewport share.
const SIZED_CLASS_NAME = "self-start h-auto max-w-full rounded-2xl object-contain";

/**
 * One poem: the illustration when it has one, title heading, the author line on the public page, the text as poem Markdown, then the date
 * and, when named, the genre footer. Raw HTML in the text is skipped and links show as their text
 * (add-poem-creation NFR-5).
 */
export function PoemView({ poem, genre, author }: PoemViewProps) {
  const { illustrationUrl, illustrationSize } = poem;
  const heading = <h1 className="text-page-title font-bold tracking-tight text-balance">{poem.title}</h1>;

  return (
    <article lang={CONTENT_LANG} className="flex flex-col gap-block">
      {illustrationUrl !== null && (
        <Image
          // Whole and in its own proportions (FR-7): at most column-wide and 80% of the viewport high, on the text's
          // left edge. The frame takes the picture's ratio, so a tall picture leaves no empty band beside it.
          // With a stored size the box is held from it before the file arrives; without one, `auto 16/9` holds
          // room until the file's own ratio is known.
          className={illustrationSize === null ? UNSIZED_CLASS_NAME : SIZED_CLASS_NAME}
          style={illustrationSize === null ? undefined : getHeldBoxStyle(illustrationSize)}
          src={illustrationUrl}
          alt={getIllustrationAlt(poem.title)}
          width={illustrationSize?.width ?? ILLUSTRATION_WIDTH}
          height={illustrationSize?.height ?? ILLUSTRATION_HEIGHT}
          sizes={ILLUSTRATION_SIZES}
          quality={IMAGE_QUALITY}
          unoptimized={isUnoptimizableImage(illustrationUrl)}
          // The page's largest above-the-fold element: fetch it with the HTML, not after layout. `preload` sets no
          // priority of its own.
          preload
          fetchPriority="high"
        />
      )}
      {author === undefined ? (
        heading
      ) : (
        // The title and the author line read as one group, closer together than the article's block gap.
        <div className="flex flex-col gap-2">
          {heading}
          <PoemAuthorLine name={author.name} href={author.href} />
        </div>
      )}
      <MarkdownText markdown={poem.text} variant="poem" />
      <footer className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <time dateTime={poem.publishedAt}>{formatPublishedDate(poem.publishedAt)}</time>
        {genre.kind === "named" && <span>{formatGenreLine(genre.name)}</span>}
      </footer>
    </article>
  );
}

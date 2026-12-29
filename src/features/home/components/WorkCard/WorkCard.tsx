import { AlignLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { IMAGE_QUALITY } from "@/shared/config/constants";
import { isUnoptimizableImage } from "@/shared/lib/image-file/is-unoptimizable-image";

import {
  CARD_TITLE_HOVER_CLASSES,
  PLACEHOLDER_ICON_SIZE,
  WORK_COVER_HEIGHT,
  WORK_COVER_SIZES,
  WORK_COVER_WIDTH,
} from "../../model/home.constants";
import { formatWorkLinkName } from "../../model/home-messages";

import styles from "./WorkCard.module.css";
import type { WorkCardProps } from "./WorkCard.types";


/**
 * One featured poem: a single link with the 3:2 cover (or the placeholder), the title and the author's name,
 * named «title, author» for assistive technology; the cover is decorative.
 */
export function WorkCard({ work }: WorkCardProps) {
  return (
    <Link
      href={work.href}
      aria-label={formatWorkLinkName(work.title, work.authorName)}
      className={`${styles.link} group block h-full rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      <div className={styles.card}>
        {work.coverUrl === null ? (
          <div aria-hidden="true" className="flex aspect-video w-full items-center justify-center bg-surface text-muted">
            <AlignLeft size={PLACEHOLDER_ICON_SIZE} strokeWidth={1.5} />
          </div>
        ) : (
          // One box for every picture, so all covers are equally tall. It is filled from the top: authors put the
          // poem's title there, so a tall picture loses its bottom.
          <Image
            className="aspect-3/2 w-full object-cover object-top"
            src={work.coverUrl}
            alt=""
            width={WORK_COVER_WIDTH}
            height={WORK_COVER_HEIGHT}
            sizes={WORK_COVER_SIZES}
            quality={IMAGE_QUALITY}
            unoptimized={isUnoptimizableImage(work.coverUrl)}
          />
        )}
        <div className="flex flex-col gap-1 p-4">
          <span className={`line-clamp-2 font-display text-lg/7 ${CARD_TITLE_HOVER_CLASSES}`}>{work.title}</span>
          <span className="line-clamp-2 text-sm/5 text-muted">{work.authorName}</span>
        </div>
      </div>
    </Link>
  );
}

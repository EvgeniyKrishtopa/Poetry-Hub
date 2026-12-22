import { User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { IMAGE_QUALITY } from "@/shared/config/constants";
import { isUnoptimizableImage } from "@/shared/lib/image-file/is-unoptimizable-image";

import { AUTHOR_PHOTO_SIZE, CARD_TITLE_HOVER_CLASSES, PLACEHOLDER_ICON_SIZE } from "../../model/home.constants";

import styles from "./AuthorCard.module.css";
import type { AuthorCardProps } from "./AuthorCard.types";


/**
 * One project author: a single link with the round photo (or the muted user icon), the name and, when there is
 * one, the short description; the photo is decorative. A row in the one-column grid, a centred column from 640 px.
 */
export function AuthorCard({ author }: AuthorCardProps) {
  return (
    <Link
      href={author.href}
      className={`${styles.link} group block h-full rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      <div className={styles.card}>
        {/* The box and the image's `sizes` hint both come from AUTHOR_PHOTO_SIZE, so they cannot drift apart. */}
        <div
          className="relative shrink-0 overflow-hidden rounded-full bg-surface"
          style={{ width: AUTHOR_PHOTO_SIZE, height: AUTHOR_PHOTO_SIZE }}
        >
          {author.photoUrl === null ? (
            <div aria-hidden="true" className="flex h-full items-center justify-center text-muted">
              <User size={PLACEHOLDER_ICON_SIZE} strokeWidth={1.5} />
            </div>
          ) : (
            <Image
              className="object-cover"
              src={author.photoUrl}
              alt=""
              fill
              sizes={`${AUTHOR_PHOTO_SIZE}px`}
              quality={IMAGE_QUALITY}
              unoptimized={isUnoptimizableImage(author.photoUrl)}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <span className={`line-clamp-2 font-display text-lg/7 [overflow-wrap:anywhere] ${CARD_TITLE_HOVER_CLASSES}`}>
            {author.name}
          </span>
          {author.description !== null && <span className="text-sm/5 text-muted">{author.description}</span>}
        </div>
      </div>
    </Link>
  );
}

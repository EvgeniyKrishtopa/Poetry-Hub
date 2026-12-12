import Link from "next/link";

import { Alert } from "@/shared/ui";

import { DIRECTORY_MESSAGES } from "../../model/author-messages";
import { authorPagePath } from "../../model/author-page-path";
import { fullName } from "../../model/full-name";

import styles from "./AuthorListContent.module.css";
import type { AuthorListContentProps } from "./AuthorListContent.types";

/** The directory's body under its heading: the unavailable alert, the empty text, or the links in order (FR-13). */
export function AuthorListContent({ result }: AuthorListContentProps) {
  if (!result.ok) return <Alert tone="danger">{DIRECTORY_MESSAGES.unavailable}</Alert>;

  if (result.authors.length === 0) return <p className="text-muted">{DIRECTORY_MESSAGES.empty}</p>;

  return (
    <ul className={`${styles.list} flex flex-col gap-3`}>
      {result.authors.map((author) => (
        <li key={author.id}>
          <Link
            href={authorPagePath(author.id)}
            className={`${styles.name} font-display text-lg text-foreground transition-colors duration-150 hover:text-title-hover focus-visible:text-title-hover`}
          >
            {fullName(author)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

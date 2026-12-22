import { CONTENT_LANG } from "@/shared/config/constants";
import { MarkdownText } from "@/shared/ui";

import { fullName } from "../../model/full-name";
import { AuthorPhoto } from "../AuthorPhoto/AuthorPhoto";

import type { AuthorProfileViewProps } from "./AuthorProfileView.types";

/** The public profile: owner link, full-name heading, photo or placeholder, about, poems entry. */
export function AuthorProfileView({ author, ownerLink, moderation, poems }: AuthorProfileViewProps) {
  const name = fullName(author);

  return (
    <article lang={CONTENT_LANG} className="flex flex-col gap-block">
      <header className="flex flex-col gap-2">
        {ownerLink}
        <h1 className="text-page-title font-bold tracking-tight text-balance">{name}</h1>
        {moderation}
      </header>
      <AuthorPhoto photoUrl={author.photoUrl} fullName={name} />
      {author.about !== null && <MarkdownText markdown={author.about} />}
      {poems}
    </article>
  );
}

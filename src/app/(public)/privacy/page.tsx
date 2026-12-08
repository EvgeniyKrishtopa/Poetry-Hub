import { CONTENT_PAGE_KEYS, ContentPage, getContentPageMetadata } from "@/features/content-page";

export function generateMetadata() {
  return getContentPageMetadata(CONTENT_PAGE_KEYS.privacyPolicy);
}

export default function PrivacyRoutePage() {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col items-start gap-block px-page-x py-page-y">
      <ContentPage entryKey={CONTENT_PAGE_KEYS.privacyPolicy} />
    </main>
  );
}

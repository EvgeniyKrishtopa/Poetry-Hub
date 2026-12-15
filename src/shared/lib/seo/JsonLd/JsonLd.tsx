import "server-only";

import { SCHEMA_ORG_CONTEXT } from "../seo.constants";
import { serializeJsonLd } from "../serialize-json-ld";

import type { JsonLdProps } from "./JsonLd.types";

/**
 * One JSON-LD block, a native `<script>` as Next's guide advises. A Server Component, so the block is in the
 * server's response, a streamed part included, and never added by a client script. The text goes through
 * `serializeJsonLd`: it is what keeps a user's text from ending the element. The CSP has no `script-src`
 * (ADR 0023), so the inline block needs no nonce.
 */
export function JsonLd({ data }: JsonLdProps) {
  const document = { "@context": SCHEMA_ORG_CONTEXT, ...data };
  const json = serializeJsonLd(document);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

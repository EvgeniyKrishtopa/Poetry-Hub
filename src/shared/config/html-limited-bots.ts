/**
 * Next's default list of HTML-limited bots, copied from `next/dist/shared/lib/router/utils/html-bots`: setting
 * `htmlLimitedBots` replaces the default instead of extending it. A test compares the copy with the installed
 * Next, so an upgrade that changes the list fails there.
 */
export const NEXT_DEFAULT_BOTS =
  /[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/;

/** Search and AI answer crawlers the default list misses. */
const ADDED_BOTS = [
  "Googlebot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  // From third-party lists: these vendors publish no crawler documentation.
  "GrokBot",
  "xAI-Grok",
  "Bytespider",
  "DeepSeekBot",
  "MoonshotBot",
  "ChatGLM-Spider",
  "PetalBot",
  "Qwen",
];

const BOT_PATTERNS = [NEXT_DEFAULT_BOTS.source, ...ADDED_BOTS];

/** User agents that get a page's metadata inside `<head>` of the first response instead of streamed into `<body>`. */
export const HTML_LIMITED_BOTS = new RegExp(BOT_PATTERNS.join("|"), "i");

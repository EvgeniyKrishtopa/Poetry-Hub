// @vitest-environment node
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";
import { describe, expect, it } from "vitest";

import nextConfig from "../../../../next.config";
import { HTML_LIMITED_BOTS, NEXT_DEFAULT_BOTS } from "../html-limited-bots";

const CRAWLER_USER_AGENTS = [
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)",
  "Mediapartners-Google",
  "Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)",
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "TelegramBot (like TwitterBot)",
  "Mozilla/5.0 (compatible; vkShare; +http://vk.com/dev/Share)",
  "WhatsApp/2.23.20.0 A",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  "Twitterbot/1.0",
  "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot",
  "Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
  "Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)",
  "Mozilla/5.0 (compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
  "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
  "Mozilla/5.0 (compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
  "GrokBot/1.0",
  "xAI-Grok/1.0",
  "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider)",
  "Mozilla/5.0 (compatible; DeepSeekBot/1.0)",
  "Mozilla/5.0 (compatible; MoonshotBot/1.0)",
  "Mozilla/5.0 (compatible; ChatGLM-Spider/1.0)",
  "Mozilla/5.0 (compatible; PetalBot; +https://webmaster.petalsearch.com/site/petalbot)",
  "Mozilla/5.0 (compatible; Qwen/1.0)",
];

const BROWSER_USER_AGENTS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 YaBrowser/25.8.0.0 Safari/537.36",
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
];

describe("HTML_LIMITED_BOTS", () => {
  // implements FR-2 of web-vitals-and-search-visibility
  it.each(CRAWLER_USER_AGENTS)("matches the crawler %s", (userAgent) => {
    expect(userAgent).toMatch(HTML_LIMITED_BOTS);
  });

  // implements FR-2 of web-vitals-and-search-visibility
  it.each(BROWSER_USER_AGENTS)("leaves the browser %s on streamed metadata", (userAgent) => {
    expect(userAgent).not.toMatch(HTML_LIMITED_BOTS);
  });

  // implements FR-2 of web-vitals-and-search-visibility
  it("copies the default list of the installed Next exactly and keeps all of it", () => {
    expect(NEXT_DEFAULT_BOTS.source).toBe(HTML_LIMITED_BOT_UA_RE.source);
    expect(HTML_LIMITED_BOTS.source.startsWith(`${NEXT_DEFAULT_BOTS.source}|`)).toBe(true);
  });

  // implements FR-2 of web-vitals-and-search-visibility
  it("is the pattern the app is configured with", () => {
    expect(nextConfig.htmlLimitedBots).toBe(HTML_LIMITED_BOTS);
  });
});

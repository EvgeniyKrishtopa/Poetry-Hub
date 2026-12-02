// @vitest-environment node
// implements FR-1, FR-2, FR-3, FR-4, NFR-1, NFR-2, NFR-3 of assistant-mcp-reports
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  CHROME_FLAGS,
  SENTRY_WRITE_TOOLS,
  SERVER_NAMES,
  SONAR_WRITE_TOOLS,
  checkMcpConfig,
  checkPermissions,
} from "../assistant-mcp-config/check.mjs";

const MCP_CONFIG_PATH = ".mcp.json";
const SETTINGS_PATH = ".claude/settings.json";
const SCOPED_SENTRY_ADDRESS = "https://mcp.sentry.dev/mcp/an-org/a-project";
const SONAR_ADDRESS = "https://api.sonarcloud.io/mcp";
const CHROME_PACKAGE_REFERENCE = "chrome-devtools-mcp@1.14.0";

// A known-good pair, built here so every fault below starts from a configuration that passes.
function goodMcpConfig() {
  return {
    mcpServers: {
      sonarqube: {
        type: "http",
        url: SONAR_ADDRESS,
        headers: {
          SONARQUBE_READ_ONLY: "true",
          SONARQUBE_TOOLSETS: "projects,issues,quality-gates,measures,security-hotspots",
        },
      },
      sentry: { type: "http", url: SCOPED_SENTRY_ADDRESS },
      "chrome-devtools": { command: "npx", args: ["-y", CHROME_PACKAGE_REFERENCE, ...CHROME_FLAGS.slice(1)] },
    },
  };
}

function goodSettings() {
  const deny = [
    ...SONAR_WRITE_TOOLS.map((tool) => `mcp__sonarqube__${tool}`),
    ...SENTRY_WRITE_TOOLS.map((tool) => `mcp__sentry__${tool}`),
  ];
  return { permissions: { allow: ["mcp__sentry__search_issues"], deny } };
}

function readJson(path) {
  const text = readFileSync(path, "utf8");
  return JSON.parse(text);
}

function withMcp(change) {
  const config = goodMcpConfig();
  change(config.mcpServers);
  return checkMcpConfig(config);
}

describe("the repository's own files", () => {
  it("pass every check", () => {
    const mcpConfig = readJson(MCP_CONFIG_PATH);
    const settings = readJson(SETTINGS_PATH);

    expect(checkMcpConfig(mcpConfig)).toEqual([]);
    expect(checkPermissions(settings)).toEqual([]);
  });

  it("declare exactly the three servers", () => {
    const mcpConfig = readJson(MCP_CONFIG_PATH);

    expect(Object.keys(mcpConfig.mcpServers).sort()).toEqual([...SERVER_NAMES].sort());
  });

  it("deny every listed write tool", () => {
    const settings = readJson(SETTINGS_PATH);
    const { deny } = settings.permissions;

    for (const tool of SONAR_WRITE_TOOLS) expect(deny).toContain(`mcp__sonarqube__${tool}`);
    for (const tool of SENTRY_WRITE_TOOLS) expect(deny).toContain(`mcp__sentry__${tool}`);
  });
});

describe("a good configuration", () => {
  it("passes", () => {
    expect(checkMcpConfig(goodMcpConfig())).toEqual([]);
    expect(checkPermissions(goodSettings())).toEqual([]);
  });

  it("accepts a ${NAME} reference and Bearer ${NAME} in a header", () => {
    const problems = withMcp((servers) => {
      servers.sentry.headers = { Authorization: "Bearer ${SENTRY_AUTH_TOKEN}", "X-Other": "${OTHER_VALUE}" };
    });

    expect(problems).toEqual([]);
  });
});

describe("FR-1 declared servers", () => {
  it("fails and names a fourth server", () => {
    const problems = withMcp((servers) => {
      servers.extra = { type: "http", url: "https://example.com/mcp" };
    });

    expect(problems).toContain(".mcp.json: unexpected server extra");
  });

  it("fails when a server is missing", () => {
    const problems = withMcp((servers) => {
      delete servers.sentry;
    });

    expect(problems).toContain(".mcp.json: the server sentry is missing");
  });
});

describe("FR-2 SonarQube access", () => {
  it("fails without the read-only header", () => {
    const problems = withMcp((servers) => {
      delete servers.sonarqube.headers.SONARQUBE_READ_ONLY;
    });

    expect(problems.some((problem) => problem.includes("SONARQUBE_READ_ONLY"))).toBe(true);
  });

  it("fails when the toolset list differs", () => {
    const problems = withMcp((servers) => {
      servers.sonarqube.headers.SONARQUBE_TOOLSETS = "projects,issues,webhooks";
    });

    expect(problems.some((problem) => problem.includes("SONARQUBE_TOOLSETS"))).toBe(true);
  });

  it.each(SONAR_WRITE_TOOLS)("fails and names %s when its deny rule is missing", (tool) => {
    const settings = goodSettings();
    settings.permissions.deny = settings.permissions.deny.filter((rule) => rule !== `mcp__sonarqube__${tool}`);

    expect(checkPermissions(settings)).toContain(`.claude/settings.json: mcp__sonarqube__${tool} has no deny rule`);
  });
});

describe("FR-3 Sentry access", () => {
  it("fails when the address names no organization and project", () => {
    const problems = withMcp((servers) => {
      servers.sentry.url = "https://mcp.sentry.dev/mcp";
    });

    expect(problems.some((problem) => problem.includes("organization and a project"))).toBe(true);
  });

  it.each(SENTRY_WRITE_TOOLS)("fails and names %s when its deny rule is missing", (tool) => {
    const settings = goodSettings();
    settings.permissions.deny = settings.permissions.deny.filter((rule) => rule !== `mcp__sentry__${tool}`);

    expect(checkPermissions(settings)).toContain(`.claude/settings.json: mcp__sentry__${tool} has no deny rule`);
  });

  it.each(SERVER_NAMES)("fails on a server-wide allow for %s", (server) => {
    for (const rule of [`mcp__${server}`, `mcp__${server}__*`]) {
      const settings = goodSettings();
      settings.permissions.allow.push(rule);

      expect(checkPermissions(settings)).toContain(`.claude/settings.json: ${rule} allows a whole server`);
    }
  });

  it("fails on an allow for every MCP server", () => {
    const settings = goodSettings();
    settings.permissions.allow.push("mcp__*");

    expect(checkPermissions(settings)).toContain(".claude/settings.json: mcp__* allows a whole server");
  });
});

describe("FR-4 Chrome DevTools flags", () => {
  it.each(["--no-usage-statistics", "--no-performance-crux"])("fails without %s", (flag) => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args = servers["chrome-devtools"].args.filter((argument) => argument !== flag);
    });

    expect(problems.some((problem) => problem.includes("the arguments must be exactly"))).toBe(true);
  });

  it("fails on an extra argument", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args.push("--no-headless");
    });

    expect(problems.some((problem) => problem.includes("the arguments must be exactly"))).toBe(true);
  });
});

describe("NFR-1 no secret in the files", () => {
  it("fails on a literal token in a header", () => {
    const problems = withMcp((servers) => {
      servers.sentry.headers = { Authorization: "Bearer sntrys_abc123" };
    });

    expect(problems.some((problem) => problem.includes("the value of Authorization"))).toBe(true);
  });

  it("fails on a literal value in env", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].env = { SOME_KEY: "abc123" };
    });

    expect(problems.some((problem) => problem.includes("the value of SOME_KEY"))).toBe(true);
  });

  it.each([
    ["credentials", "https://user:pass@mcp.sentry.dev/mcp/an-org/a-project", "credentials"],
    ["a query string", "https://mcp.sentry.dev/mcp/an-org/a-project?token=abc", "query string"],
  ])("fails on an address with %s", (_label, url, expected) => {
    const problems = withMcp((servers) => {
      servers.sentry.url = url;
    });

    expect(problems.some((problem) => problem.includes(expected))).toBe(true);
  });

  it.each(["-e", "--env-file", "--env-file=.env"])("fails on the argument %s", (argument) => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args.push(argument);
    });

    expect(problems.some((problem) => problem.includes("passes the environment"))).toBe(true);
  });
});

describe("NFR-2 exact versions and expected identities", () => {
  it.each(["chrome-devtools-mcp@latest", "chrome-devtools-mcp", "chrome-devtools-mcp@1.14"])(
    "fails on the package reference %s",
    (reference) => {
      const problems = withMcp((servers) => {
        servers["chrome-devtools"].args[1] = reference;
      });

      expect(problems.some((problem) => problem.includes("exact version"))).toBe(true);
    },
  );

  it("fails on a look-alike package with an exact version", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args[1] = "chrome-devtools-mcp-pro@1.14.0";
    });

    expect(problems.some((problem) => problem.includes("expected chrome-devtools-mcp"))).toBe(true);
  });

  it.each([
    ["sonarqube", "https://api.sonarcloud.io.evil.example/mcp", "api.sonarcloud.io"],
    ["sentry", "https://mcp.sentry.dev.evil.example/mcp/an-org/a-project", "mcp.sentry.dev"],
  ])("fails on a look-alike host for %s", (server, url, expectedHost) => {
    const problems = withMcp((servers) => {
      servers[server].url = url;
    });

    expect(problems.some((problem) => problem.includes(`expected ${expectedHost}`))).toBe(true);
  });
});

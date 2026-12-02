// @vitest-environment node
// implements FR-1, FR-2, FR-3, FR-4, NFR-1, NFR-2, NFR-3 of assistant-mcp-reports
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  CHROME_ALLOWED_TOOLS,
  CHROME_FLAGS,
  SENTRY_READ_TOOLS,
  SENTRY_WRITE_TOOLS,
  SERVER_NAMES,
  SONAR_READ_TOOLS,
  SONAR_WRITE_TOOLS,
  checkMcpConfig,
  checkPermissions,
} from "../assistant-mcp-config/check.mjs";

const MCP_CONFIG_PATH = ".mcp.json";
const SETTINGS_PATH = ".claude/settings.json";
const SCOPED_SENTRY_ADDRESS = "https://mcp.sentry.dev/mcp/an-org/a-project";
const SONAR_ADDRESS = "https://api.sonarcloud.io/mcp";
const CHROME_PACKAGE_REFERENCE = "chrome-devtools-mcp@1.14.0";
const SONAR_TOOLSETS = "projects,issues,quality-gates,measures,security-hotspots";

const UNKNOWN_VALUE_MESSAGE = "is neither a ${NAME} reference nor a known non-secret setting";
const CHROME_ARGUMENTS_MESSAGE = `chrome-devtools: the arguments must be exactly ${CHROME_FLAGS.join(" ")} plus the pinned package`;
const EXACT_VERSION_MESSAGE = "chrome-devtools: the package needs an exact version, not latest or none";

// A known-good pair, built here so every fault below starts from a configuration that passes.
function goodMcpConfig() {
  return {
    mcpServers: {
      sonarqube: {
        type: "http",
        url: SONAR_ADDRESS,
        headers: { SONARQUBE_READ_ONLY: "true", SONARQUBE_TOOLSETS: SONAR_TOOLSETS },
      },
      sentry: { type: "http", url: SCOPED_SENTRY_ADDRESS },
      "chrome-devtools": { command: "npx", args: ["-y", CHROME_PACKAGE_REFERENCE, ...CHROME_FLAGS] },
    },
  };
}

function goodSettings() {
  const allow = [
    ...SONAR_READ_TOOLS.map((tool) => `mcp__sonarqube__${tool}`),
    ...SENTRY_READ_TOOLS.map((tool) => `mcp__sentry__${tool}`),
    ...CHROME_ALLOWED_TOOLS.map((tool) => `mcp__chrome-devtools__${tool}`),
  ];
  const deny = [
    ...SONAR_WRITE_TOOLS.map((tool) => `mcp__sonarqube__${tool}`),
    ...SENTRY_WRITE_TOOLS.map((tool) => `mcp__sentry__${tool}`),
  ];
  return { permissions: { allow, deny } };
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

function withSettings(change) {
  const settings = goodSettings();
  change(settings.permissions);
  return checkPermissions(settings);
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

  it("allow exactly the reviewed read tools of the three servers and nothing else under mcp__", () => {
    const settings = readJson(SETTINGS_PATH);
    const allowed = settings.permissions.allow.filter((rule) => rule.startsWith("mcp__")).sort();
    const expected = goodSettings()
      .permissions.allow.filter((rule) => rule.startsWith("mcp__"))
      .sort();

    expect(allowed).toEqual(expected);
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

    expect(problems).toEqual([".mcp.json: unexpected server extra"]);
  });

  it("fails when a server is missing", () => {
    const problems = withMcp((servers) => {
      delete servers.sentry;
    });

    expect(problems).toEqual([".mcp.json: the server sentry is missing"]);
  });
});

describe("FR-2 SonarQube access", () => {
  it("fails without the read-only header", () => {
    const problems = withMcp((servers) => {
      delete servers.sonarqube.headers.SONARQUBE_READ_ONLY;
    });

    expect(problems).toEqual(['sonarqube: SONARQUBE_READ_ONLY must be "true"']);
  });

  it("fails when the toolset list differs", () => {
    const problems = withMcp((servers) => {
      servers.sonarqube.headers.SONARQUBE_TOOLSETS = "projects,issues,webhooks";
    });

    expect(problems).toContain(`sonarqube: SONARQUBE_TOOLSETS must be exactly ${SONAR_TOOLSETS}`);
  });

  it("fails on a path other than /mcp", () => {
    const problems = withMcp((servers) => {
      servers.sonarqube.url = "https://api.sonarcloud.io/anything";
    });

    expect(problems).toEqual(["sonarqube: the path is /anything, expected /mcp"]);
  });

  it.each(SONAR_WRITE_TOOLS)("fails and names %s when its deny rule is missing", (tool) => {
    const problems = withSettings((permissions) => {
      permissions.deny = permissions.deny.filter((rule) => rule !== `mcp__sonarqube__${tool}`);
    });

    expect(problems).toEqual([`.claude/settings.json: mcp__sonarqube__${tool} has no deny rule`]);
  });
});

describe("FR-3 Sentry access", () => {
  it("fails when the address names no organization and project", () => {
    const problems = withMcp((servers) => {
      servers.sentry.url = "https://mcp.sentry.dev/mcp";
    });

    expect(problems).toEqual(["sentry: the address must name an organization and a project after /mcp/"]);
  });

  it.each(SENTRY_WRITE_TOOLS)("fails and names %s when its deny rule is missing", (tool) => {
    const problems = withSettings((permissions) => {
      permissions.deny = permissions.deny.filter((rule) => rule !== `mcp__sentry__${tool}`);
    });

    expect(problems).toEqual([`.claude/settings.json: mcp__sentry__${tool} has no deny rule`]);
  });

  it.each(SERVER_NAMES)("fails on a server-wide allow for %s", (server) => {
    for (const rule of [`mcp__${server}`, `mcp__${server}__*`]) {
      const problems = withSettings((permissions) => {
        permissions.allow.push(rule);
      });

      expect(problems).toEqual([`.claude/settings.json: ${rule} allows a whole server`]);
    }
  });

  it("fails on an allow for every MCP server", () => {
    const problems = withSettings((permissions) => {
      permissions.allow.push("mcp__*");
    });

    expect(problems).toEqual([".claude/settings.json: mcp__* allows a whole server"]);
  });

  it.each(["mcp__sentry__create_*", "mcp__*__search_issues"])("fails on the wildcard allow %s", (rule) => {
    const problems = withSettings((permissions) => {
      permissions.allow.push(rule);
    });

    expect(problems).toEqual([`.claude/settings.json: ${rule} is a wildcard allow`]);
  });

  it("fails on an allowed tool that is not on the reviewed read list", () => {
    const rule = "mcp__sentry__create_something_new";
    const problems = withSettings((permissions) => {
      permissions.allow.push(rule);
    });

    expect(problems).toEqual([`.claude/settings.json: ${rule} is allowed but is not on the reviewed read list`]);
  });

  it("fails on a listed write tool placed in allow", () => {
    const rule = "mcp__sentry__update_issue";
    const problems = withSettings((permissions) => {
      permissions.allow.push(rule);
    });

    expect(problems).toContain(`.claude/settings.json: ${rule} is both allowed and denied`);
    expect(problems).toContain(`.claude/settings.json: ${rule} is allowed but is not on the reviewed read list`);
  });
});

describe("FR-4 Chrome DevTools flags", () => {
  it.each(CHROME_FLAGS)("fails without %s", (flag) => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args = servers["chrome-devtools"].args.filter((argument) => argument !== flag);
    });

    expect(problems).toEqual([CHROME_ARGUMENTS_MESSAGE]);
  });

  it("fails without -y", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args = servers["chrome-devtools"].args.filter((argument) => argument !== "-y");
    });

    expect(problems).toContain("chrome-devtools: the first argument must be -y");
  });

  it("fails on an extra argument", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args.push("--no-headless");
    });

    expect(problems).toEqual([CHROME_ARGUMENTS_MESSAGE]);
  });

  it("fails when the package reference is not the second argument", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args = ["-y", "--headless", CHROME_PACKAGE_REFERENCE, ...CHROME_FLAGS.slice(1)];
    });

    expect(problems).toContain(CHROME_ARGUMENTS_MESSAGE);
  });

  it("fails when the package reference appears twice", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args.push(CHROME_PACKAGE_REFERENCE);
    });

    expect(problems).toEqual([CHROME_ARGUMENTS_MESSAGE]);
  });

  it.each(["sh", "node", "npx.cmd"])("fails on the command %s", (command) => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].command = command;
    });

    expect(problems).toEqual(["chrome-devtools: the command must be npx"]);
  });
});

describe("NFR-1 no secret in the files", () => {
  it("fails on a literal token in a header", () => {
    const problems = withMcp((servers) => {
      servers.sentry.headers = { Authorization: "Bearer sntrys_abc123" };
    });

    expect(problems).toEqual([`sentry headers: the value of Authorization ${UNKNOWN_VALUE_MESSAGE}`]);
  });

  it("fails on a literal inside a longer value that holds a reference", () => {
    const problems = withMcp((servers) => {
      servers.sentry.headers = { Authorization: "Bearer abc-${SENTRY_AUTH_TOKEN}" };
    });

    expect(problems).toEqual([`sentry headers: the value of Authorization ${UNKNOWN_VALUE_MESSAGE}`]);
  });

  it("fails on a literal value in env", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].env = { SOME_KEY: "abc123" };
    });

    expect(problems).toEqual([`chrome-devtools env: the value of SOME_KEY ${UNKNOWN_VALUE_MESSAGE}`]);
  });

  it.each([
    ["credentials", "https://user:pass@mcp.sentry.dev/mcp/an-org/a-project", "sentry: the address carries credentials"],
    [
      "a query string",
      "https://mcp.sentry.dev/mcp/an-org/a-project?token=abc",
      "sentry: the address carries a query string or fragment",
    ],
  ])("fails on an address with %s", (_label, url, expected) => {
    const problems = withMcp((servers) => {
      servers.sentry.url = url;
    });

    expect(problems).toEqual([expected]);
  });

  it.each([
    ["http", "http://mcp.sentry.dev/mcp/an-org/a-project", "sentry: the address must use https"],
    ["a port", "https://mcp.sentry.dev:8443/mcp/an-org/a-project", "sentry: the address must not name a port"],
  ])("fails on an address with %s", (_label, url, expected) => {
    const problems = withMcp((servers) => {
      servers.sentry.url = url;
    });

    expect(problems).toEqual([expected]);
  });

  it.each(["-e", "--env-file", "--env-file=.env"])("fails on the argument %s", (argument) => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args.push(argument);
    });

    expect(problems).toContain(`chrome-devtools: the argument ${argument} passes the environment`);
  });
});

describe("NFR-2 exact versions and expected identities", () => {
  it.each(["chrome-devtools-mcp@latest", "chrome-devtools-mcp", "chrome-devtools-mcp@1.14"])(
    "fails on the package reference %s",
    (reference) => {
      const problems = withMcp((servers) => {
        servers["chrome-devtools"].args[1] = reference;
      });

      expect(problems).toContain(EXACT_VERSION_MESSAGE);
    },
  );

  it("fails on a look-alike package with an exact version", () => {
    const problems = withMcp((servers) => {
      servers["chrome-devtools"].args[1] = "chrome-devtools-mcp-pro@1.14.0";
    });

    expect(problems).toContain("chrome-devtools: the package is chrome-devtools-mcp-pro, expected chrome-devtools-mcp");
  });

  it.each([
    [
      "sonarqube",
      "https://api.sonarcloud.io.evil.example/mcp",
      "sonarqube: the host is api.sonarcloud.io.evil.example, expected api.sonarcloud.io",
    ],
    [
      "sentry",
      "https://mcp.sentry.dev.evil.example/mcp/an-org/a-project",
      "sentry: the host is mcp.sentry.dev.evil.example, expected mcp.sentry.dev",
    ],
  ])("fails on a look-alike host for %s", (server, url, expected) => {
    const problems = withMcp((servers) => {
      servers[server].url = url;
    });

    expect(problems).toEqual([expected]);
  });
});

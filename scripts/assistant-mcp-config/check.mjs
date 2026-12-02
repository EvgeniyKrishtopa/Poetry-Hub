// Checks `.mcp.json` and `.claude/settings.json` against the assistant's access policy (docs/assistant-reports.md,
// ADR 0032). Pure functions over parsed JSON: no network, no installed MCP server. Each check returns problem
// messages; an empty list means the configuration is acceptable.

export const SERVER_NAMES = ["sonarqube", "sentry", "chrome-devtools"];

const SONAR_HOST = "api.sonarcloud.io";
const SENTRY_HOST = "mcp.sentry.dev";
const CHROME_PACKAGE = "chrome-devtools-mcp";

const SONAR_READ_ONLY_HEADER = "SONARQUBE_READ_ONLY";
const SONAR_TOOLSETS_HEADER = "SONARQUBE_TOOLSETS";
const SONAR_TOOLSETS = "projects,issues,quality-gates,measures,security-hotspots";

// Settings that are not private, so they may be written literally (and are visible and testable).
const NON_SECRET_SETTINGS = {
  [SONAR_READ_ONLY_HEADER]: "true",
  [SONAR_TOOLSETS_HEADER]: SONAR_TOOLSETS,
};

export const CHROME_FLAGS = ["-y", "--headless", "--isolated", "--no-usage-statistics", "--no-performance-crux"];

// Tools that change state at the vendor, start work there, or call other tools (design D3). Names come from the
// live servers (tasks 1.1 and 1.2 of assistant-mcp-reports); the Sonar ones come from the vendor's documentation.
export const SONAR_WRITE_TOOLS = ["change_sonar_issue_status", "change_security_hotspot_status", "create_webhook"];

export const SENTRY_WRITE_TOOLS = [
  "add_issue_note",
  "add_team_to_project",
  "analyze_issue_with_seer",
  "create_alert_rule",
  "create_dsn",
  "create_metric_monitor",
  "create_monitor",
  "create_project",
  "create_team",
  "create_uptime_monitor",
  "delete_alert_rule",
  "delete_metric_monitor",
  "delete_monitor_environment",
  "delete_uptime_monitor",
  "link_issue",
  "onboarding_status_update",
  "remove_team_from_project",
  "submit_feedback_to_sentry_team",
  "unlink_issue",
  "update_alert_rule",
  "update_dsn",
  "update_issue",
  "update_metric_monitor",
  "update_project",
  "update_uptime_monitor",
];

const SECRET_REFERENCE = /^(Bearer )?\$\{[A-Z_][A-Z0-9_]*\}$/;
const SENTRY_SCOPED_PATH = /^\/mcp\/[a-z0-9_-]+\/[a-z0-9_-]+$/;
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;
const FORBIDDEN_ENV_ARGUMENTS = ["-e", "--env-file"];

function toolRule(server, tool) {
  return `mcp__${server}__${tool}`;
}

function wholeServerRules() {
  const rules = ["mcp__*"];
  for (const server of SERVER_NAMES) {
    rules.push(`mcp__${server}`, `mcp__${server}__*`);
  }
  return rules;
}

function parseAddress(entry) {
  try {
    return new URL(entry.url);
  } catch {
    return null;
  }
}

function checkAddress(name, entry) {
  const address = parseAddress(entry);
  if (!address) {
    return [`${name}: the address is missing or not a URL`];
  }
  const problems = [];
  if (address.username || address.password) {
    problems.push(`${name}: the address carries credentials`);
  }
  if (address.search || address.hash) {
    problems.push(`${name}: the address carries a query string or fragment`);
  }
  return problems;
}

function checkSettingValues(name, values) {
  const problems = [];
  for (const [key, value] of Object.entries(values ?? {})) {
    const isReference = typeof value === "string" && SECRET_REFERENCE.test(value);
    const isKnownSetting = NON_SECRET_SETTINGS[key] === value;
    if (!isReference && !isKnownSetting) {
      problems.push(`${name}: the value of ${key} is neither a \${NAME} reference nor a known non-secret setting`);
    }
  }
  return problems;
}

function checkServerList(servers) {
  const names = Object.keys(servers ?? {});
  const problems = [];
  for (const expected of SERVER_NAMES) {
    if (!names.includes(expected)) {
      problems.push(`.mcp.json: the server ${expected} is missing`);
    }
  }
  for (const name of names) {
    if (!SERVER_NAMES.includes(name)) {
      problems.push(`.mcp.json: unexpected server ${name}`);
    }
  }
  return problems;
}

function checkSonar(entry) {
  if (!entry) return [];
  const problems = [...checkAddress("sonarqube", entry)];
  const address = parseAddress(entry);
  if (address && address.hostname !== SONAR_HOST) {
    problems.push(`sonarqube: the host is ${address.hostname}, expected ${SONAR_HOST}`);
  }
  const headers = entry.headers ?? {};
  if (headers[SONAR_READ_ONLY_HEADER] !== "true") {
    problems.push(`sonarqube: ${SONAR_READ_ONLY_HEADER} must be "true"`);
  }
  if (headers[SONAR_TOOLSETS_HEADER] !== SONAR_TOOLSETS) {
    problems.push(`sonarqube: ${SONAR_TOOLSETS_HEADER} must be exactly ${SONAR_TOOLSETS}`);
  }
  problems.push(...checkSettingValues("sonarqube headers", headers));
  return problems;
}

function checkSentry(entry) {
  if (!entry) return [];
  const problems = [...checkAddress("sentry", entry)];
  const address = parseAddress(entry);
  if (address && address.hostname !== SENTRY_HOST) {
    problems.push(`sentry: the host is ${address.hostname}, expected ${SENTRY_HOST}`);
  }
  if (address && !SENTRY_SCOPED_PATH.test(address.pathname)) {
    problems.push("sentry: the address must name an organization and a project after /mcp/");
  }
  problems.push(...checkSettingValues("sentry headers", entry.headers));
  return problems;
}

function findPackageReference(args) {
  return args.find((argument) => !argument.startsWith("-"));
}

function checkChrome(entry) {
  if (!entry) return [];
  const args = entry.args ?? [];
  const problems = [];
  for (const argument of args) {
    const isForbidden = FORBIDDEN_ENV_ARGUMENTS.some(
      (forbidden) => argument === forbidden || argument.startsWith(`${forbidden}=`),
    );
    if (isForbidden) {
      problems.push(`chrome-devtools: the argument ${argument} passes the environment`);
    }
  }
  const reference = findPackageReference(args);
  const separator = reference ? reference.lastIndexOf("@") : -1;
  const packageName = separator > 0 ? reference.slice(0, separator) : reference;
  const version = separator > 0 ? reference.slice(separator + 1) : "";
  if (packageName !== CHROME_PACKAGE) {
    problems.push(`chrome-devtools: the package is ${packageName}, expected ${CHROME_PACKAGE}`);
  }
  if (!EXACT_VERSION.test(version)) {
    problems.push("chrome-devtools: the package needs an exact version, not latest or none");
  }
  const flags = args.filter((argument) => argument !== reference);
  if (JSON.stringify(flags) !== JSON.stringify(CHROME_FLAGS)) {
    problems.push(`chrome-devtools: the arguments must be exactly ${CHROME_FLAGS.join(" ")} plus the pinned package`);
  }
  problems.push(...checkSettingValues("chrome-devtools env", entry.env));
  return problems;
}

export function checkMcpConfig(mcpConfig) {
  const servers = mcpConfig?.mcpServers;
  return [
    ...checkServerList(servers),
    ...checkSonar(servers?.sonarqube),
    ...checkSentry(servers?.sentry),
    ...checkChrome(servers?.["chrome-devtools"]),
  ];
}

export function checkPermissions(settings) {
  const allow = settings?.permissions?.allow ?? [];
  const deny = settings?.permissions?.deny ?? [];
  const problems = [];
  const writeTools = [
    ["sonarqube", SONAR_WRITE_TOOLS],
    ["sentry", SENTRY_WRITE_TOOLS],
  ];
  for (const [server, tools] of writeTools) {
    for (const tool of tools) {
      const rule = toolRule(server, tool);
      if (!deny.includes(rule)) {
        problems.push(`.claude/settings.json: ${rule} has no deny rule`);
      }
    }
  }
  for (const rule of wholeServerRules()) {
    if (allow.includes(rule)) {
      problems.push(`.claude/settings.json: ${rule} allows a whole server`);
    }
  }
  return problems;
}

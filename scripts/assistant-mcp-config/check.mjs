// Checks `.mcp.json` and `.claude/settings.json` against the assistant's access policy (docs/assistant-reports.md,
// ADR 0032). Pure functions over parsed JSON: no network, no installed MCP server. Each check returns problem
// messages; an empty list means the configuration is acceptable.

export const SERVER_NAMES = ["sonarqube", "sentry", "chrome-devtools"];

const SONAR_HOST = "api.sonarcloud.io";
const SONAR_PATH = "/mcp";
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

const CHROME_COMMAND = "npx";
const CHROME_AUTO_CONFIRM_FLAG = "-y";
// The flags after the package reference. `-y` comes first and the reference second: that is how npx reads them.
export const CHROME_FLAGS = ["--headless", "--isolated", "--no-usage-statistics", "--no-performance-crux"];

// The only tools the settings may allow (design D5). Reads only; a new vendor tool is not here, so it prompts, and
// adding it to `allow` fails the guard until someone reviews it and lists it here.
export const SONAR_READ_TOOLS = [
  "get_component_measures",
  "get_project_quality_gate_status",
  "list_branches",
  "list_organizations",
  "list_pull_requests",
  "list_quality_gates",
  "search_metrics",
  "search_my_sonarqube_projects",
  "search_security_hotspots",
  "search_sonar_issues_in_projects",
  "show_security_hotspot",
];

export const SENTRY_READ_TOOLS = [
  "whoami",
  "find_organizations",
  "find_projects",
  "find_releases",
  "find_related_issues",
  "get_issue_details",
  "get_issue_activity",
  "get_issue_breadcrumbs",
  "get_issue_tag_values",
  "get_event_stacktrace",
  "get_release_details",
  "get_trace_details",
  "get_sentry_resource",
  "search_issues",
  "search_issue_events",
  "search_errors",
  "search_logs",
  "search_traces",
  "search_docs",
  "get_doc",
];

export const CHROME_ALLOWED_TOOLS = [
  "new_page",
  "navigate_page",
  "list_pages",
  "select_page",
  "close_page",
  "performance_start_trace",
  "performance_stop_trace",
  "performance_analyze_insight",
];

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

function reviewedReadRules() {
  const readTools = [
    ["sonarqube", SONAR_READ_TOOLS],
    ["sentry", SENTRY_READ_TOOLS],
    ["chrome-devtools", CHROME_ALLOWED_TOOLS],
  ];
  const rules = [];
  for (const [server, tools] of readTools) {
    for (const tool of tools) {
      rules.push(toolRule(server, tool));
    }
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
  if (address.protocol !== "https:") {
    problems.push(`${name}: the address must use https`);
  }
  if (address.port !== "") {
    problems.push(`${name}: the address must not name a port`);
  }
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
  if (address && address.pathname !== SONAR_PATH) {
    problems.push(`sonarqube: the path is ${address.pathname}, expected ${SONAR_PATH}`);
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

function checkChrome(entry) {
  if (!entry) return [];
  const args = entry.args ?? [];
  const problems = [];
  if (entry.command !== CHROME_COMMAND) {
    problems.push(`chrome-devtools: the command must be ${CHROME_COMMAND}`);
  }
  if (args[0] !== CHROME_AUTO_CONFIRM_FLAG) {
    problems.push(`chrome-devtools: the first argument must be ${CHROME_AUTO_CONFIRM_FLAG}`);
  }
  for (const argument of args) {
    const isForbidden = FORBIDDEN_ENV_ARGUMENTS.some(
      (forbidden) => argument === forbidden || argument.startsWith(`${forbidden}=`),
    );
    if (isForbidden) {
      problems.push(`chrome-devtools: the argument ${argument} passes the environment`);
    }
  }
  const reference = args[1];
  const separator = typeof reference === "string" ? reference.lastIndexOf("@") : -1;
  const packageName = separator > 0 ? reference.slice(0, separator) : reference;
  const version = separator > 0 ? reference.slice(separator + 1) : "";
  if (packageName !== CHROME_PACKAGE) {
    problems.push(`chrome-devtools: the package is ${packageName}, expected ${CHROME_PACKAGE}`);
  }
  if (!EXACT_VERSION.test(version)) {
    problems.push("chrome-devtools: the package needs an exact version, not latest or none");
  }
  const flags = args.slice(2);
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
  const reviewedReads = reviewedReadRules();
  const wholeServer = wholeServerRules();
  for (const rule of allow.filter((entry) => entry.startsWith("mcp__"))) {
    if (wholeServer.includes(rule)) {
      problems.push(`.claude/settings.json: ${rule} allows a whole server`);
    } else if (rule.includes("*")) {
      problems.push(`.claude/settings.json: ${rule} is a wildcard allow`);
    } else if (!reviewedReads.includes(rule)) {
      problems.push(`.claude/settings.json: ${rule} is allowed but is not on the reviewed read list`);
    }
    if (deny.includes(rule)) {
      problems.push(`.claude/settings.json: ${rule} is both allowed and denied`);
    }
  }
  return problems;
}

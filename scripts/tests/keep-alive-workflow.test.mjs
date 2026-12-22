// @vitest-environment node
// implements FR-4 and NFR-2 of deploy-preparation
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const WORKFLOW_PATH = ".github/workflows/keep-alive.yml";
const CI_WORKFLOW_PATH = ".github/workflows/ci.yml";
const PACKAGE_PATH = "package.json";
const PINNED_ACTION_PATTERN = /uses:\s*([^@\s]+)@([0-9a-f]{40})\b/g;

// The workflow as text, comments and blank lines dropped, so a comment that names `secrets` or `run:` counts for
// nothing. No YAML parser is installed, and one extra dependency is not worth a one-file check.
function readWorkflowLines(path) {
  const text = readFileSync(path, "utf8");
  const lines = text.split("\n");
  const withoutComments = lines.map((line) => line.replace(/#.*$/, "").trimEnd());
  return withoutComments.filter((line) => line !== "");
}

// The lines that belong to one step: those after its first line that are indented deeper than the line's own dash.
function readStepLines(lines, firstLine) {
  const index = lines.indexOf(firstLine);
  if (index === -1) return [];
  const indent = firstLine.search(/\S/);
  const following = lines.slice(index + 1);
  const length = following.findIndex((line) => line.search(/\S/) <= indent);
  if (length === -1) return following;
  return following.slice(0, length);
}

function readActionReferences(path) {
  const text = readFileSync(path, "utf8");
  const matches = text.matchAll(PINNED_ACTION_PATTERN);
  const entries = Array.from(matches, (match) => [match[1], match[2]]);
  return new Map(entries);
}

const RUN_STEP_LINE = "      - run: npm run keep-alive";

const workflowLines = readWorkflowLines(WORKFLOW_PATH);
const workflowText = workflowLines.join("\n");

describe("the keep-alive workflow", () => {
  it("runs on manual dispatch and on the schedule of four runs a day at 17 minutes past the hour", () => {
    const crons = workflowLines.filter((line) => line.includes("cron:")).map((line) => line.trim());
    expect(crons).toEqual(['- cron: "17 */6 * * *"']);
    expect(workflowLines).toContain("  workflow_dispatch:");
  });

  it("asks for a read-only token: one permissions block, holding contents: read only", () => {
    const blocks = workflowLines.filter((line) => line.trim().startsWith("permissions:"));
    expect(blocks).toEqual(["permissions:"]);
    const blockStart = workflowLines.indexOf("permissions:");
    expect(workflowLines[blockStart + 1]).toBe("  contents: read");
    // The next line leaves the block: it is not indented.
    expect(workflowLines[blockStart + 2]).toMatch(/^\S/);
  });

  it("references no secret", () => {
    expect(workflowText).not.toMatch(/\bsecrets\b/);
  });

  it("hands both inputs, from repository variables, to the step that runs the script", () => {
    const stepLines = readStepLines(workflowLines, RUN_STEP_LINE);

    expect(stepLines).toEqual([
      "        env:",
      "          SUPABASE_URL: ${{ vars.SUPABASE_URL }}",
      "          SUPABASE_PUBLISHABLE_KEY: ${{ vars.SUPABASE_PUBLISHABLE_KEY }}",
    ]);
  });

  it("has one run step, `npm run keep-alive`, a script package.json defines", () => {
    const runSteps = workflowLines.map((line) => line.trim()).filter((line) => /^(- )?run:/.test(line));
    expect(runSteps).toEqual(["- run: npm run keep-alive"]);

    const packageText = readFileSync(PACKAGE_PATH, "utf8");
    const packageJson = JSON.parse(packageText);
    expect(packageJson.scripts["keep-alive"]).toBe("node scripts/keep-alive.mjs");
  });

  it("stops its job after 10 minutes and takes Node from .nvmrc", () => {
    const limits = workflowLines.filter((line) => line.includes("timeout-minutes:")).map((line) => line.trim());
    expect(limits).toEqual(["timeout-minutes: 10"]);
    expect(workflowText).toContain("node-version-file: .nvmrc");
  });

  it("pins its actions to the same commits as ci.yml, every one by a full SHA", () => {
    const usesLines = workflowLines.filter((line) => line.includes("uses:"));
    const references = readActionReferences(WORKFLOW_PATH);
    expect(references.size).toBe(usesLines.length);
    const actions = Array.from(references.keys());
    const sortedActions = actions.sort();
    expect(sortedActions).toEqual(["actions/checkout", "actions/setup-node"]);

    const ciReferences = readActionReferences(CI_WORKFLOW_PATH);
    for (const [action, sha] of references) {
      expect(ciReferences.get(action), `${action} differs from ci.yml`).toBe(sha);
    }
  });
});

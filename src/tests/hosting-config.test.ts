// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const VERCEL_CONFIG_FILE = "vercel.json";
const PACKAGE_FILE = "package.json";
const NVMRC_FILE = ".nvmrc";

/** The major version at the start of `.nvmrc`, with or without a leading `v`. */
const NVMRC_MAJOR = /^v?(\d+)/;

/** Frankfurt, the region of the Supabase project. A Hobby plan runs functions in one region only. */
const FRANKFURT_REGION = "fra1";

/**
 * Only `main` deploys. The catch-all is `**` and not `*`, because `*` stops at `/` and this
 * repository's branches are named `feature/…` and `chore/…`.
 */
const DEPLOYMENT_RULES = { main: true, "**": false };

interface VercelConfig {
  readonly regions?: readonly string[];
  readonly git?: { readonly deploymentEnabled?: Readonly<Record<string, boolean>> };
}

interface PackageManifest {
  readonly engines?: { readonly node?: string };
}

function readVercelConfig(): VercelConfig {
  const text = readFileSync(VERCEL_CONFIG_FILE, "utf8");
  const config: VercelConfig = JSON.parse(text);
  return config;
}

function readDeclaredNodeVersion(): string | undefined {
  const text = readFileSync(PACKAGE_FILE, "utf8");
  const manifest: PackageManifest = JSON.parse(text);
  return manifest.engines?.node;
}

function readNvmrcMajor(): string {
  const text = readFileSync(NVMRC_FILE, "utf8");
  const version = text.trim();
  const major = NVMRC_MAJOR.exec(version)?.[1];
  if (major === undefined) {
    throw new Error(`${NVMRC_FILE} must start with a Node major version, found "${version}"`);
  }
  return major;
}

describe("vercel.json", () => {
  // implements FR-2 of deploy-preparation
  it("runs the functions in Frankfurt and nowhere else", () => {
    const config = readVercelConfig();

    expect(config.regions).toEqual([FRANKFURT_REGION]);
  });

  // implements FR-2 of deploy-preparation
  it("pins the deployment rules: main on, every other branch off", () => {
    const config = readVercelConfig();

    expect(config.git?.deploymentEnabled).toEqual(DEPLOYMENT_RULES);
  });
});

describe("package.json engines", () => {
  // The host builds with the version `engines.node` names and ignores its own project setting then; CI reads `.nvmrc`.
  // implements FR-3 of deploy-preparation
  it("names the Node major that .nvmrc names", () => {
    const nvmrcMajor = readNvmrcMajor();
    const expected = `${nvmrcMajor}.x`;
    const declared = readDeclaredNodeVersion();
    const message = `engines.node is "${declared ?? "missing"}" but .nvmrc names Node ${nvmrcMajor}, so it must be "${expected}"`;

    expect(declared, message).toBe(expected);
  });
});

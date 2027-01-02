// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { describe, expect, it } from "vitest";

const PACKAGE_FILE = "package.json";
const SRC_DIR = "src";

const SOURCE_FILE = /\.tsx?$/;
/** `import "./x"` or `import "@/x"`: a file of this app imported only for what it does when it loads. */
const SIDE_EFFECT_IMPORT = /^import\s+["']((?:\.|@\/)[^"']+)["']/gm;

/** Keeps every stylesheet; any other entry names one file from the repository root, `./src/polyfill.ts`. */
const STYLESHEETS = "*.css";
const STYLESHEET_EXTENSION = ".css";
const ROOT_PREFIX = "./";
/** An import leaves the extension out. */
const SOURCE_EXTENSIONS = [".ts", ".tsx"];
const ALIAS_PREFIX = "@/";

interface PackageManifest {
  readonly sideEffects?: readonly string[];
}

function readKeptFiles(): readonly string[] {
  const text = readFileSync(PACKAGE_FILE, "utf8");
  const manifest: PackageManifest = JSON.parse(text);
  return manifest.sideEffects ?? [];
}

/** Production source files; the test runner drops nothing, so tests may import as they like. */
function sourceFiles(): string[] {
  return readdirSync(SRC_DIR, { recursive: true, encoding: "utf8" })
    .filter((path) => SOURCE_FILE.test(path) && !path.split("/").includes("tests"))
    .map((path) => join(SRC_DIR, path));
}

function sideEffectImports(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const matches = [...text.matchAll(SIDE_EFFECT_IMPORT)];
  return matches.map((match) => match[1] ?? "");
}

/** The imported file as an entry of the list would name it, without the extension the import leaves out. */
function importedPath(file: string, specifier: string): string {
  const path = specifier.startsWith(ALIAS_PREFIX)
    ? join(SRC_DIR, specifier.slice(ALIAS_PREFIX.length))
    : join(dirname(file), specifier);
  return `${ROOT_PREFIX}${path}`;
}

function isKept(path: string, keptFiles: readonly string[]): boolean {
  if (path.endsWith(STYLESHEET_EXTENSION)) return keptFiles.includes(STYLESHEETS);
  return SOURCE_EXTENSIONS.some((extension) => keptFiles.includes(`${path}${extension}`));
}

describe("package.json sideEffects", () => {
  // implements NFR-2 of collapsible-collections-and-polish: without the list one import from a feature's index brings
  // every page of that feature, the drag-and-drop library included, to every route.
  it("keeps stylesheets and single files that exist, so the bundler drops everything else a page does not use", () => {
    const keptFiles = readKeptFiles();
    const missingFiles = keptFiles.filter((entry) => entry !== STYLESHEETS && !existsSync(entry));

    expect(keptFiles).toContain(STYLESHEETS);
    expect(missingFiles).toEqual([]);
  });

  it("covers every file imported only for its side effects", () => {
    const keptFiles = readKeptFiles();
    const imports = sourceFiles().flatMap((file) =>
      sideEffectImports(file).map((specifier) => importedPath(file, specifier)),
    );
    const dropped = imports.filter((path) => !isKept(path, keptFiles));

    expect(imports).not.toEqual([]);
    expect(dropped, `add these files to sideEffects in ${PACKAGE_FILE}, or the build drops them`).toEqual([]);
  });
});

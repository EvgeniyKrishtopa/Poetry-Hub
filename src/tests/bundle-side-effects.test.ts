// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

import { describe, expect, it } from "vitest";

const PACKAGE_FILE = "package.json";
const SRC_DIR = "src";

const SOURCE_FILE = /\.tsx?$/;
/** `import "./x"` or `import "@/x"`: a file of this app imported only for what it does when it loads. */
const SIDE_EFFECT_IMPORT = /^import\s+["']((?:\.|@\/)[^"']+)["']/gm;

/** The bundler keeps a stylesheet nobody imports a name from, and drops any other such file. */
const KEPT_FILES = ["*.css"];
const KEPT_EXTENSION = ".css";

interface PackageManifest {
  readonly sideEffects?: readonly string[];
}

function readKeptFiles(): readonly string[] | undefined {
  const text = readFileSync(PACKAGE_FILE, "utf8");
  const manifest: PackageManifest = JSON.parse(text);
  return manifest.sideEffects;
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

describe("package.json sideEffects", () => {
  // implements NFR-2 of collapsible-collections-and-polish: without the list one import from a feature's index brings
  // every page of that feature, the drag-and-drop library included, to every route.
  it("lets the bundler drop everything unused except stylesheets", () => {
    expect(readKeptFiles()).toEqual(KEPT_FILES);
  });

  it("covers every file imported only for its side effects", () => {
    const imports = sourceFiles().flatMap((file) =>
      sideEffectImports(file).map((specifier) => ({ file, imported: basename(specifier) })),
    );
    const dropped = imports.filter(({ imported }) => !imported.endsWith(KEPT_EXTENSION));

    expect(imports).not.toEqual([]);
    expect(dropped, `add these files to sideEffects in ${PACKAGE_FILE}, or the build drops them`).toEqual([]);
  });
});

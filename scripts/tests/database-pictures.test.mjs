// @vitest-environment node
// implements FR-4, FR-5, FR-6, NFR-1 of database-backup-commands
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { parseDump } from "../database/dump-file.mjs";
import { buildLoadScript } from "../database/load-script.mjs";
import { restorePictures } from "../database/pictures.mjs";
import { DATABASE_CONTAINER, runLoadScript } from "../database/run-psql.mjs";
import { EMAIL, FILES, ILLUSTRATION, LEFTOVER, PHOTO, createMac, dataDump } from "./database-fixtures.mjs";

const LOCAL = { kind: "local" };
const HOSTED = { kind: "hosted", ref: "abcdefghijklmnopqrst" };

const roots = [];

function setUp(overrides) {
  const mac = createMac(overrides);
  roots.push(mac.state.root);
  return mac;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

function keyOf({ bucket, path }) {
  return `${bucket}/${path}`;
}

describe("runLoadScript", () => {
  const { tables } = parseDump(dataDump());
  const script = buildLoadScript(LOCAL, tables);

  function run(mac) {
    return runLoadScript(mac.io, script);
  }

  it("stops psql at the first error and keeps its error text to a code", () => {
    const mac = setUp();
    run(mac);

    const [[command, words, options]] = mac.io.spawn.mock.calls;
    expect([command, ...words.slice(0, 4)]).toEqual(["docker", "exec", "-i", DATABASE_CONTAINER, "psql"]);
    expect(words).toContain("--set=ON_ERROR_STOP=1");
    expect(words).toContain("--set=VERBOSITY=sqlstate");
    expect(options.input).toBe(script.text);
  });

  it("succeeds once the last marker is printed", () => {
    const mac = setUp();

    expect(run(mac)).toEqual({ ok: true });
  });

  it("names the table whose row was refused, and not the row", () => {
    const refusedStep = script.steps.indexOf("public.poems");
    const mac = setUp({ refusedStep });

    expect(run(mac)).toEqual({
      ok: false,
      isUnknown: false,
      lines: ["public.poems: refused by the database (error 23505), and every change was taken back"],
    });
  });

  it.each(["auth.users", "emptying the tables"])("says why an old backup may not fit when the failed step is %s", (step) => {
    const mac = setUp({ refusedStep: script.steps.indexOf(step) });
    const result = run(mac);

    expect(result.lines[0]).toContain(`${step}: refused`);
    expect(result.lines[1]).toContain("Supabase changes its account tables");
  });

  it("names a refusal that comes before the first table", () => {
    const mac = setUp({ refusedStep: 0 });

    expect(run(mac).lines).toEqual([
      "opening the transaction: refused by the database (error 23505), and every change was taken back",
    ]);
  });

  it("calls the result unknown when the last marker is missing without an error", () => {
    const mac = setUp({ connectionLost: true });
    const result = run(mac);

    expect(result.ok).toBe(false);
    expect(result.isUnknown).toBe(true);
    expect(result.lines.join("\n")).not.toContain(EMAIL);
  });

  it("starts nothing for a target it has no connection to", () => {
    const mac = setUp();

    expect(() => runLoadScript(mac.io, { ...script, target: HOSTED })).toThrow(TypeError);
    expect(mac.started()).toEqual([]);
  });

  it("looks for the container that the CLI names after this project", () => {
    const configFile = new URL("../../supabase/config.toml", import.meta.url);
    const [, projectId] = /^project_id = "(.+)"$/m.exec(readFileSync(configFile, "utf8"));

    expect(DATABASE_CONTAINER).toBe(`supabase_db_${projectId}`);
  });
});

describe("restorePictures", () => {
  /** A backup that lists `files` and holds all of them but `lost`. */
  function writeBackup(mac, name, files, lost = []) {
    const folder = join(mac.state.root, name);
    for (const { bucket, path, content } of files.filter((file) => !lost.includes(file))) {
      const file = join(folder, bucket, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
    const { tables } = parseDump(dataDump({ files }));
    return { folder, tables };
  }

  /** Runs after the rows of `dataDump` were restored; the safety copy lists what the target did, without `lost`. */
  function restore(mac, { safetyFiles = mac.state.targetFiles, lost, target = LOCAL } = {}) {
    const chosen = writeBackup(mac, "chosen", FILES);
    const safetyCopy = writeBackup(mac, "safety", safetyFiles, lost);
    return restorePictures(mac.io, target, { chosen, safetyCopy });
  }

  function hintFor({ bucket }) {
    return `to see the files of ${bucket}, run: npx supabase storage ls -r ss:///${bucket} --experimental`;
  }

  function storageCalls(mac, action) {
    return mac.started().filter((line) => line.includes(`storage ${action}`));
  }

  function listed(mac) {
    return mac.state.targetFiles.map(keyOf).sort();
  }

  const LATER = { ...PHOTO, path: "author-1/later.jpg", content: "later" };

  it("uploads every named picture under its path with its recorded type and cache time", () => {
    const mac = setUp();
    const result = restore(mac);

    expect(result).toEqual({ ok: true, lines: [] });
    expect(listed(mac)).toEqual([keyOf(PHOTO), keyOf(ILLUSTRATION)]);
    const folder = join(mac.state.root, "chosen");
    expect(storageCalls(mac, "cp")).toEqual(
      [PHOTO, ILLUSTRATION].map((picture) =>
        [
          "npx --no supabase storage cp",
          join(folder, picture.bucket, picture.path),
          `ss:///${keyOf(picture)}`,
          `--content-type ${picture.type} --cache-control ${picture.cacheControl} --experimental --yes`,
        ].join(" "),
      ),
    );
  });

  it("does not upload a file that no row names", () => {
    const mac = setUp();
    restore(mac);

    expect(mac.started().some((line) => line.includes(LEFTOVER.path))).toBe(false);
  });

  it("leaves a picture alone that is already in its place", () => {
    const mac = setUp({ targetFiles: [PHOTO, ILLUSTRATION] });

    expect(restore(mac)).toEqual({ ok: true, lines: [] });
    expect(storageCalls(mac, "")).toEqual([]);
  });

  it("removes files that no row names and the safety copy holds, before the first upload", () => {
    const mac = setUp({ targetFiles: [LATER, LEFTOVER] });
    const result = restore(mac);

    expect(result).toEqual({ ok: true, lines: [] });
    expect(listed(mac)).toEqual([keyOf(PHOTO), keyOf(ILLUSTRATION)]);
    const actions = storageCalls(mac, "").map((line) => / storage (\w+) /.exec(line)[1]);
    expect(actions).toEqual(["rm", "rm", "cp", "cp"]);
  });

  it("confirms each removal, because the CLI skips an unconfirmed one and reports success", () => {
    const mac = setUp({ targetFiles: [LEFTOVER] });
    restore(mac);

    expect(storageCalls(mac, "rm")[0]).toMatch(/ --yes$/);
  });

  it.each([
    ["was uploaded after the safety copy was made", { safetyFiles: [] }],
    ["is listed by the safety copy without its file", { safetyFiles: [LATER], lost: [LATER] }],
  ])("leaves a file in place that %s, and says so", (_case, safetyCopy) => {
    const mac = setUp({ targetFiles: [LATER] });
    const result = restore(mac, safetyCopy);

    const note = `${LATER.bucket}: ${LATER.path} was left in place, because no backup has it`;
    expect(result).toEqual({ ok: true, lines: [note] });
    expect(storageCalls(mac, "rm")).toEqual([]);
    expect(listed(mac)).toContain(keyOf(LATER));
  });

  it("uploads a listed picture again when its file was lost", () => {
    const mac = setUp({ targetFiles: [PHOTO, { ...ILLUSTRATION, content: undefined }] });
    const result = restore(mac, { safetyFiles: [PHOTO, ILLUSTRATION], lost: [ILLUSTRATION] });

    expect(result).toEqual({ ok: true, lines: [] });
    expect(storageCalls(mac, "rm")).toHaveLength(1);
    expect(storageCalls(mac, "cp")).toHaveLength(1);
    const again = mac.state.targetFiles.find((file) => file.path === ILLUSTRATION.path);
    expect(again.content).toBe(ILLUSTRATION.content);
  });

  it("succeeds with a note when a row names a picture that the backup never had", () => {
    const unknown = { bucket: PHOTO.bucket, path: "author-2/never.jpg" };
    const mac = setUp({ named: [PHOTO, unknown] });
    const result = restore(mac);

    expect(result.ok).toBe(true);
    expect(result.lines).toEqual([
      `${unknown.bucket}: ${unknown.path} is named by a row, but the backup has no such file`,
    ]);
  });

  it("tries the other files after a refused one, and a second run uploads only that one", () => {
    const mac = setUp({ brokenUploads: [PHOTO.path] });
    const result = restore(mac);

    const refusal = `${PHOTO.bucket}: ${PHOTO.path} could not be uploaded`;
    expect(result).toEqual({ ok: false, lines: [refusal, hintFor(PHOTO)] });
    expect(listed(mac)).toEqual([keyOf(ILLUSTRATION)]);

    mac.state.brokenUploads = [];
    mac.io.spawn.mockClear();
    expect(restore(mac).ok).toBe(true);
    const uploads = storageCalls(mac, "cp");
    expect(uploads).toHaveLength(1);
    expect(uploads[0]).toContain(PHOTO.path);
  });

  it("names a file that could not be removed and still uploads the rest", () => {
    const mac = setUp({ targetFiles: [LEFTOVER], brokenActions: ["storage rm"] });
    const result = restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([`${LEFTOVER.bucket}: ${LEFTOVER.path} could not be removed`, hintFor(LEFTOVER)]);
    expect(storageCalls(mac, "cp")).toHaveLength(2);
  });

  it("changes no picture when the target's list cannot be read", () => {
    const mac = setUp({ unreadableState: true });
    const result = restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("no picture was changed");
    expect(result.lines.slice(1)).toEqual([hintFor(PHOTO), hintFor(ILLUSTRATION)]);
    expect(storageCalls(mac, "")).toEqual([]);
  });

  it("has no hosted connection yet", () => {
    const mac = setUp();

    expect(() => restore(mac, { target: HOSTED })).toThrow(TypeError);
    expect(mac.started()).toEqual([]);
  });
});

// @vitest-environment node
// implements FR-4, FR-5, FR-6, NFR-1 of database-backup-commands
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { parseDump } from "../database/dump-file.mjs";
import { buildLoadScript } from "../database/load-script.mjs";
import { restorePictures } from "../database/pictures.mjs";
import { DATABASE_CONTAINER, runLoadScript } from "../database/run-psql.mjs";
import {
  BEFORE_RESTORE,
  EMAIL,
  FILES,
  ILLUSTRATION,
  LEFTOVER,
  PHOTO,
  RESTORED_AT,
  UPLOADED_AT,
  createMac,
  dataDump,
} from "./database-fixtures.mjs";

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
    return runLoadScript(mac.io, LOCAL, script);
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

  it("answers with the time the rows were replaced", () => {
    const mac = setUp();

    expect(run(mac)).toEqual({ ok: true, beganAt: RESTORED_AT });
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

    expect(() => runLoadScript(mac.io, { kind: "production" }, script)).toThrow(TypeError);
    expect(mac.started()).toEqual([]);
  });

  it("looks for the container that the CLI names after this project", () => {
    const configFile = new URL("../../supabase/config.toml", import.meta.url);
    const [, projectId] = /^project_id = "(.+)"$/m.exec(readFileSync(configFile, "utf8"));

    expect(DATABASE_CONTAINER).toBe(`supabase_db_${projectId}`);
  });
});

describe("restorePictures", () => {
  const { tables } = parseDump(dataDump());

  /** Runs on a backup that holds `saved`, after the rows of `dataDump` were restored. */
  function restore(mac, { saved = FILES, lostPictures = [], target = LOCAL } = {}) {
    const folder = join(mac.state.root, "backup");
    for (const { bucket, path, content } of saved) {
      const file = join(folder, bucket, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
    return restorePictures(mac.io, target, { folder, tables, beganAt: RESTORED_AT, lostPictures });
  }

  function storageCalls(mac, action) {
    return mac.started().filter((line) => line.includes(`storage ${action}`));
  }

  function listed(mac) {
    return mac.state.targetFiles.map(keyOf).sort();
  }

  const listedBefore = (file) => ({ ...file, createdAt: BEFORE_RESTORE });

  it("uploads every named picture under its path with its recorded type and cache time", () => {
    const mac = setUp();
    const result = restore(mac);

    expect(result).toEqual({ ok: true, lines: [] });
    expect(listed(mac)).toEqual([keyOf(PHOTO), keyOf(ILLUSTRATION)]);
    for (const line of storageCalls(mac, "cp")) {
      expect(line).toContain("--content-type image/png --cache-control max-age=3600");
      expect(line).not.toContain(" -r ");
    }
  });

  it("does not upload a file that no row names", () => {
    const mac = setUp();
    restore(mac);

    expect(mac.started().some((line) => line.includes(LEFTOVER.path))).toBe(false);
  });

  it("leaves a picture alone that is already in its place", () => {
    const mac = setUp({ targetFiles: [listedBefore(PHOTO), listedBefore(ILLUSTRATION)] });

    expect(restore(mac)).toEqual({ ok: true, lines: [] });
    expect(storageCalls(mac, "")).toEqual([]);
  });

  it("removes older files that no row names, before the first upload", () => {
    const later = { bucket: PHOTO.bucket, path: "author-1/later.jpg" };
    const mac = setUp({ targetFiles: [listedBefore(later), listedBefore(LEFTOVER)] });
    const result = restore(mac);

    expect(result.ok).toBe(true);
    expect(listed(mac)).toEqual([keyOf(PHOTO), keyOf(ILLUSTRATION)]);
    const actions = storageCalls(mac, "").map((line) => / storage (\w+) /.exec(line)[1]);
    expect(actions).toEqual(["rm", "rm", "cp", "cp"]);
  });

  it("confirms each removal, because the CLI skips an unconfirmed one and reports success", () => {
    const mac = setUp({ targetFiles: [listedBefore(LEFTOVER)] });
    restore(mac);

    expect(storageCalls(mac, "rm")[0]).toMatch(/ --yes$/);
  });

  it("keeps a picture that a reader uploaded after the rows were replaced", () => {
    const uploaded = { bucket: PHOTO.bucket, path: "author-1/new.jpg", createdAt: UPLOADED_AT };
    const mac = setUp({ targetFiles: [uploaded] });
    const result = restore(mac);

    expect(result).toEqual({ ok: true, lines: [] });
    expect(listed(mac)).toContain(keyOf(uploaded));
  });

  it("uploads a listed picture again when its file was lost", () => {
    const mac = setUp({ targetFiles: [listedBefore(PHOTO), listedBefore(ILLUSTRATION)] });
    const result = restore(mac, { lostPictures: [keyOf(ILLUSTRATION)] });

    expect(result).toEqual({ ok: true, lines: [] });
    expect(storageCalls(mac, "rm")).toHaveLength(1);
    expect(storageCalls(mac, "cp")).toHaveLength(1);
    const again = mac.state.targetFiles.find((file) => file.path === ILLUSTRATION.path);
    expect(again.content).toBe(ILLUSTRATION.content);
  });

  it("leaves a file in place when the bucket has its only copy, and says so", () => {
    const only = { bucket: PHOTO.bucket, path: "author-1/only.jpg" };
    const mac = setUp({ targetFiles: [listedBefore(only)] });
    const result = restore(mac, { lostPictures: [keyOf(only)] });

    expect(result.ok).toBe(true);
    expect(result.lines).toEqual([`${only.bucket}: ${only.path} was left in place, because no backup has it`]);
    expect(listed(mac)).toContain(keyOf(only));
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

    expect(result).toEqual({ ok: false, lines: [`${PHOTO.bucket}: ${PHOTO.path} could not be uploaded`] });
    expect(listed(mac)).toEqual([keyOf(ILLUSTRATION)]);

    mac.state.brokenUploads = [];
    mac.io.spawn.mockClear();
    expect(restore(mac).ok).toBe(true);
    const uploads = storageCalls(mac, "cp");
    expect(uploads).toHaveLength(1);
    expect(uploads[0]).toContain(PHOTO.path);
  });

  it("names a file that could not be removed and still uploads the rest", () => {
    const mac = setUp({ targetFiles: [listedBefore(LEFTOVER)], brokenActions: ["storage rm"] });
    const result = restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([`${LEFTOVER.bucket}: ${LEFTOVER.path} could not be removed`]);
    expect(storageCalls(mac, "cp")).toHaveLength(2);
  });

  it("changes no picture when the target's list cannot be read", () => {
    const mac = setUp({ unreadableState: true });
    const result = restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("no picture was changed");
    expect(storageCalls(mac, "")).toEqual([]);
  });

  it("has no hosted connection yet", () => {
    const mac = setUp();

    expect(() => restore(mac, { target: HOSTED })).toThrow(TypeError);
    expect(mac.started()).toEqual([]);
  });
});

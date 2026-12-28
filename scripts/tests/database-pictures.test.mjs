// @vitest-environment node
// implements FR-4, FR-6, NFR-1 of database-backup-commands
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { parseDump } from "../database/dump-file.mjs";
import { buildLoadScript } from "../database/load-script.mjs";
import { uploadPictures } from "../database/pictures.mjs";
import { DATABASE_CONTAINER, runLoadScript } from "../database/run-psql.mjs";
import { EMAIL, FILES, ILLUSTRATION, PHOTO, createMac, dataDump } from "./database-fixtures.mjs";

const roots = [];

function setUp(overrides) {
  const mac = createMac(overrides);
  roots.push(mac.state.root);
  return mac;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

describe("runLoadScript", () => {
  const { tables } = parseDump(dataDump());
  const script = buildLoadScript(tables);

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

  it("looks for the container that the CLI names after this project", () => {
    const configFile = new URL("../../supabase/config.toml", import.meta.url);
    const [, projectId] = /^project_id = "(.+)"$/m.exec(readFileSync(configFile, "utf8"));

    expect(DATABASE_CONTAINER).toBe(`supabase_db_${projectId}`);
  });
});

describe("uploadPictures", () => {
  function upload(mac, dump = dataDump()) {
    const { tables } = parseDump(dump);
    return uploadPictures(mac.io, { folder: join(mac.state.root, "backup"), tables });
  }

  /** A folder that holds every file, as a checked backup does. */
  function setUpBackup(overrides) {
    const mac = setUp(overrides);
    for (const { bucket, path, content } of FILES) {
      const file = join(mac.state.root, "backup", bucket, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
    return mac;
  }

  it("uploads every named picture under its path with its recorded type and cache time, and no leftover", () => {
    const mac = setUpBackup();
    const result = upload(mac);

    expect(result).toEqual({ ok: true, lines: [] });
    expect(mac.started()).toEqual(
      [PHOTO, ILLUSTRATION].map((picture) =>
        [
          "npx --no supabase storage cp",
          join(mac.state.root, "backup", picture.bucket, picture.path),
          `ss:///${picture.bucket}/${picture.path}`,
          `--content-type ${picture.type} --cache-control ${picture.cacheControl} --experimental --yes`,
        ].join(" "),
      ),
    );
  });

  it("tries the other files after a refused one, and names the refused one", () => {
    const mac = setUpBackup({ brokenUploads: [PHOTO.path] });
    const result = upload(mac);

    expect(result).toEqual({
      ok: false,
      lines: [
        `${PHOTO.bucket}: ${PHOTO.path} could not be uploaded`,
        `to see the files of ${PHOTO.bucket}, run: npx supabase storage ls -r ss:///${PHOTO.bucket} --experimental`,
      ],
    });
    expect(mac.state.targetFiles.map((file) => file.path)).toEqual([ILLUSTRATION.path]);
  });

  it("succeeds with a note when a row names a picture that the backup never had", () => {
    const mac = setUpBackup();
    const result = upload(mac, dataDump({ photoPath: "author-2/never.jpg" }));

    const note = "author-photos: author-2/never.jpg is named by a row, but the backup has no such file";
    expect(result).toEqual({ ok: true, lines: [note] });
  });
});

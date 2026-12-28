// @vitest-environment node
// implements FR-2, FR-3, FR-4, FR-6, FR-8, NFR-1, NFR-3 of database-backup-commands
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { writeManifest } from "../database/backup-folder.mjs";
import { runBackup } from "../database/make-backup.mjs";
import { runRestore } from "../database/restore.mjs";
import { BACKUP_NAME, EMAIL, ILLUSTRATION, MIGRATIONS, NOW, PHOTO, REF, createMac } from "./database-fixtures.mjs";

const SECOND_NAME = "2026-12-28_141333";
const LATER_MIGRATION = "20261101000000";
const USAGE = "usage: npm run db:restore -- --target local|hosted --backup <name>";
const RESET = `npx supabase db reset --no-seed --version ${MIGRATIONS.at(-1)}`;
const RESTORE_AGAIN = `run the restore again: npm run db:restore -- --target local --backup ${BACKUP_NAME}`;
const TEST_DATA_BACK = "to bring the test data back, run: npx supabase db reset";
const CACHED_PAGES = expect.stringContaining("shows old pages from its cache");
const LOCAL_RUN = ["--target", "local", "--backup", BACKUP_NAME];
const ONE_MINUTE_MS = 60_000;

const roots = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

/** A disk with one complete backup; the calls that made it are forgotten. */
async function setUp(overrides) {
  const mac = createMac();
  roots.push(mac.state.root);
  await runBackup(mac.io, { image: mac.state.image, readLinkedRefFile: () => REF });
  Object.assign(mac.state, overrides);
  mac.io.spawn.mockClear();
  mac.reported.length = 0;
  return mac;
}

function restore(mac, argv = LOCAL_RUN, repoVersions = MIGRATIONS) {
  return runRestore(mac.io, { image: mac.state.image, argv, readRepoVersions: () => repoVersions });
}

/** The steps that change something, in the order they were started. */
function changes(mac) {
  const writing = mac.io.spawn.mock.calls.map(([command, words, options]) => {
    if (command === "docker" && options.input?.includes("truncate")) return "load";
    if (command !== "npx") return undefined;
    const action = words.slice(2, 4).join(" ");
    return ["db reset", "migration up", "storage cp", "storage rm"].includes(action) ? action : undefined;
  });
  return writing.filter((action) => action !== undefined);
}

function openedDisk(mac) {
  return mac.started().some((line) => line.startsWith("hdiutil"));
}

describe("db:restore --target local", () => {
  it("builds the structure, loads the rows, applies later migrations, then uploads the pictures", async () => {
    const mac = await setUp();
    const result = await restore(mac, LOCAL_RUN, [...MIGRATIONS, LATER_MIGRATION]);

    expect(changes(mac)).toEqual(["db reset", "load", "migration up", "storage cp", "storage cp"]);
    expect(result).toEqual({
      ok: true,
      lines: [`backup ${BACKUP_NAME} is restored locally: poems 2, authors 1, pictures 2`, CACHED_PAGES, TEST_DATA_BACK],
    });
    expect(mac.state.targetFiles.map((file) => file.path)).toEqual([PHOTO.path, ILLUSTRATION.path]);
    expect(mac.state.isOpen).toBe(false);
  });

  it("resets to the backup's last migration without the test data, whatever order the manifest has", async () => {
    const mac = await setUp();
    const folder = join(mac.state.mountPoint, BACKUP_NAME);
    const manifest = JSON.parse(readFileSync(join(folder, "manifest.json"), "utf8"));
    writeManifest(folder, { ...manifest, migrations: MIGRATIONS.toReversed() });
    await restore(mac, LOCAL_RUN, [...MIGRATIONS, LATER_MIGRATION]);

    const reset = mac.started().find((line) => line.includes("db reset"));
    expect(reset).toBe(`npx --no supabase db reset --no-seed --version ${MIGRATIONS.at(-1)}`);
  });

  it("never names a hosted project, not even when the environment does", async () => {
    const mac = await setUp();
    mac.io.env = { SUPABASE_PROJECT_ID: REF };
    await restore(mac);

    const calls = mac.io.spawn.mock.calls.filter(([command]) => command === "npx");
    expect(calls.length).toBeGreaterThan(0);
    for (const [, words, options] of calls) {
      expect(words.some((word) => word.includes("remote") || word.includes(REF))).toBe(false);
      expect(options.env).toEqual({});
    }
  });
});

describe("db:restore --target local, before anything is changed", () => {
  it("reports a stopped local stack before the disk is opened", async () => {
    const mac = await setUp({ stack: false });
    const result = await restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("npx supabase start");
    expect(openedDisk(mac)).toBe(false);
  });

  it.each(["2.109.0", ""])("refuses the CLI version '%s', which could write to the linked project", async (cliVersion) => {
    const mac = await setUp({ cliVersion });
    const result = await restore(mac);

    expect(result).toEqual({ ok: false, lines: ["the Supabase CLI here is not version 3: run `npm ci` first"] });
    expect(openedDisk(mac)).toBe(false);
    expect(changes(mac)).toEqual([]);
  });

  it("reports a stopped Docker before the disk is opened", async () => {
    const mac = await setUp({ docker: false });
    const result = await restore(mac);

    expect(result.lines[0]).toContain("start Docker");
    expect(openedDisk(mac)).toBe(false);
  });

  it.each([
    ["with a named backup", LOCAL_RUN],
    ["without options", []],
  ])("creates no disk when there is none, %s", async (_case, argv) => {
    const mac = createMac();
    roots.push(mac.state.root);
    const result = await restore(mac, argv);

    expect(result.ok).toBe(false);
    expect(result.lines.at(-1)).toContain("npm run db:backup");
    expect(openedDisk(mac)).toBe(false);
  });

  it("refuses a backup with a migration that this checkout does not have, and names it", async () => {
    const mac = await setUp();
    const [known, missing] = MIGRATIONS;
    const result = await restore(mac, LOCAL_RUN, [known]);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(missing);
    expect(result.lines[0]).not.toContain(known);
    expect(result.lines).toContain("nothing was changed");
    expect(changes(mac)).toEqual([]);
  });

  it("refuses a backup that was damaged after it was made", async () => {
    const mac = await setUp();
    rmSync(join(mac.state.mountPoint, BACKUP_NAME, PHOTO.bucket, PHOTO.path));
    const result = await restore(mac);

    expect(result).toEqual({
      ok: false,
      lines: [`${PHOTO.bucket}: ${PHOTO.path} is missing or damaged`, "nothing was changed"],
    });
    expect(changes(mac)).toEqual([]);
    expect(mac.state.isOpen).toBe(false);
  });

  it.each([
    ["is not finished", "2026-12-29_090000.partial", "2026-12-29_090000.partial: not finished"],
    ["has no manifest", "2026-12-28_1412", "2026-12-28_1412: no manifest"],
    ["does not exist", "../volume", "there is no backup named ../volume"],
  ])("refuses a backup that %s and lists the usable ones", async (_case, name, reason) => {
    const mac = await setUp();
    if (!name.startsWith("..")) mkdirSync(join(mac.state.mountPoint, name));
    const result = await restore(mac, ["--target", "local", "--backup", name]);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(reason);
    expect(result.lines.slice(1, 4)).toEqual(["nothing was changed", USAGE, "the backups that can be restored:"]);
    expect(result.lines.slice(4)).toEqual([expect.stringContaining(`${BACKUP_NAME}: made`)]);
    expect(changes(mac)).toEqual([]);
  });
});

describe("db:restore, when a step fails", () => {
  it("stops after a failed reset", async () => {
    const mac = await setUp({ brokenActions: ["db reset"] });
    const result = await restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      `the local database could not be built again; to see why, run: ${RESET}`,
      `once that is solved, ${RESTORE_AGAIN}`,
      TEST_DATA_BACK,
    ]);
    expect(changes(mac)).toEqual(["db reset"]);
  });

  it("starts no later step after a refused row, and says that the database is empty", async () => {
    const mac = await setUp({ refusedStep: 2 });
    const result = await restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("auth.users: refused by the database (error 23505)");
    expect(result.lines.slice(-2)).toEqual(["the local database is empty now", TEST_DATA_BACK]);
    expect(changes(mac)).toEqual(["db reset", "load"]);
  });

  it("does not claim to know what a lost connection left behind", async () => {
    const mac = await setUp({ connectionLost: true });
    const result = await restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("unknown");
    expect(result.lines).toContain(RESTORE_AGAIN);
    expect(result.lines).not.toContain("the local database is empty now");
    expect(changes(mac)).toEqual(["db reset", "load"]);
  });

  it("says that the data is on the older structure when a later migration fails", async () => {
    const mac = await setUp({ brokenActions: ["migration up"] });
    const result = await restore(mac, LOCAL_RUN, [...MIGRATIONS, LATER_MIGRATION]);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      "later migrations: one failed; to see why, run: npx supabase migration up",
      "the rows are loaded on the older structure, and no picture was uploaded",
      TEST_DATA_BACK,
    ]);
    expect(changes(mac)).toEqual(["db reset", "load", "migration up"]);
  });

  it("names a picture that was not uploaded and says how to finish", async () => {
    const mac = await setUp({ brokenUploads: [PHOTO.path] });
    const result = await restore(mac);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      `${PHOTO.bucket}: ${PHOTO.path} could not be uploaded`,
      `to see the files of ${PHOTO.bucket}, run: npx supabase storage ls -r ss:///${PHOTO.bucket} --experimental`,
      `the rows are restored; for the pictures ${RESTORE_AGAIN}`,
      CACHED_PAGES,
      TEST_DATA_BACK,
    ]);
  });

  it("prints none of the programs' own error text", async () => {
    const broken = [
      { refusedStep: 2 },
      { connectionLost: true },
      { unreadableState: true },
      { brokenActions: ["db reset"] },
      { brokenActions: ["migration up"] },
      { password: false },
    ];
    for (const overrides of broken) {
      const mac = await setUp(overrides);
      const result = await restore(mac);
      const printed = [...mac.reported, ...result.lines].join("\n");

      expect(result.ok).toBe(false);
      expect(printed).not.toContain("secret");
      expect(printed).not.toContain(EMAIL);
    }
  });
});

describe("db:restore, when the choice is not clear", () => {
  async function setUpTwoBackups() {
    const mac = await setUp();
    mac.io.now = () => new Date(NOW.getTime() + ONE_MINUTE_MS);
    await runBackup(mac.io, { image: mac.state.image, readLinkedRefFile: () => REF });
    mac.io.spawn.mockClear();
    return mac;
  }

  it("prints the usage and both backups when nothing is named", async () => {
    const mac = await setUpTwoBackups();
    const result = await restore(mac, []);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      "--target must be one of: local, hosted",
      "--backup must name one backup",
      USAGE,
      "the backups that can be restored:",
      `${SECOND_NAME}: made 2026-12-28 14:13, project ${REF}, poems 2, authors 1, pictures 2`,
      `${BACKUP_NAME}: made 2026-12-28 14:12, project ${REF}, poems 2, authors 1, pictures 2`,
    ]);
    const programs = mac.io.spawn.mock.calls.map(([command]) => command);
    expect(new Set(programs)).toEqual(new Set(["hdiutil", "plutil"]));
  });

  it.each([
    ["an unknown target", ["--target", "production", "--backup", BACKUP_NAME], "--target must be one of: local, hosted"],
    ["both targets", ["--target", "local", "--target", "hosted", "--backup", BACKUP_NAME], "--target must be one of"],
    ["two backups", [...LOCAL_RUN, "--backup", SECOND_NAME], "--backup must name one backup"],
    ["no backup", ["--target", "local"], "--backup must name one backup"],
    ["no target", ["--backup", BACKUP_NAME], "--target must be one of: local, hosted"],
    ["an option without the `--` that npm needs", ["local", BACKUP_NAME], "the options were not understood"],
  ])("changes nothing for %s", async (_case, argv, reason) => {
    const mac = await setUp();
    const result = await restore(mac, argv);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(reason);
    expect(result.lines.at(-1)).toContain(`${BACKUP_NAME}: made`);
    expect(changes(mac)).toEqual([]);
  });

  it("still prints the usage when the disk is not opened", async () => {
    const mac = await setUp({ password: false });
    const result = await restore(mac, []);

    expect(result.lines.join("\n")).toContain("usage: npm run db:restore");
    expect(result.lines.at(-1)).toContain("the backup disk was not opened");
  });

  it("does not offer a backup that cannot be restored", async () => {
    const mac = await setUp();
    const { mountPoint } = mac.state;
    rmSync(join(mountPoint, BACKUP_NAME), { recursive: true });
    mkdirSync(join(mountPoint, "2026-12-29_090000.partial"));
    const result = await restore(mac, []);

    expect(result.lines.at(-1)).toBe("the disk has no backup that can be restored");
  });

  it("starts nothing for a hosted target, which has no restore yet", async () => {
    const mac = await setUp();
    const result = await restore(mac, ["--target", "hosted", "--backup", BACKUP_NAME]);

    expect(result.ok).toBe(false);
    expect(result.lines).toContain("nothing was changed");
    expect(mac.started()).toEqual([]);
  });
});

describe("db-restore.mjs", () => {
  it("passes the typed options on and exits non-zero", () => {
    const script = fileURLToPath(new URL("../db-restore.mjs", import.meta.url));
    const emptyFolder = mkdtempSync(join(tmpdir(), "database-backup-"));
    roots.push(emptyFolder);
    // No Docker on this PATH, and a home folder with no disk in it.
    const env = { PATH: emptyFolder, HOME: emptyFolder };
    const run = (...options) => spawnSync(process.execPath, [script, ...options], { env, encoding: "utf8" });
    const unclear = run("--target", "production", "--backup", BACKUP_NAME);
    const clear = run(...LOCAL_RUN);

    expect(unclear.status).toBe(1);
    expect(unclear.stderr).toContain("db:restore: --target must be one of: local, hosted");
    expect(clear.status).toBe(1);
    expect(clear.stderr).toContain("db:restore: Docker is not running");
    expect(readdirSync(emptyFolder)).toEqual([]);
  });
});

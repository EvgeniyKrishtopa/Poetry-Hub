// @vitest-environment node
// implements FR-9, FR-2, NFR-3 of database-backup-commands
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { writeManifest } from "../database/backup-folder.mjs";
import { runList } from "../database/list-backups.mjs";
import { NOW, REF, createMac } from "./database-fixtures.mjs";

const roots = [];

function setUp(overrides) {
  const mac = createMac(overrides);
  roots.push(mac.state.root);
  return mac;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

function addDisk(mac, folders) {
  mkdirSync(mac.state.image);
  for (const folder of folders) mkdirSync(join(mac.state.mountPoint, folder), { recursive: true });
}

function addManifest(mac, folder, overrides = {}) {
  const content = {
    createdAt: NOW.toISOString(),
    projectRef: REF,
    migrations: [],
    numbers: { poems: 12, authors: 2, pictures: 9 },
    rows: {},
    lostPictures: [],
    ...overrides,
  };
  writeManifest(join(mac.state.mountPoint, folder), content);
}

function list(mac) {
  return runList(mac.io, { image: mac.state.image });
}

describe("db:list", () => {
  it("shows every folder, newest first, each with what can be done with it", async () => {
    const mac = setUp();
    addDisk(mac, ["2026-12-28_1412", "2026-12-28_141233", "2026-12-29_090000.partial", ".fseventsd"]);
    addManifest(mac, "2026-12-28_141233");
    const result = await list(mac);

    expect(result).toEqual({
      ok: true,
      lines: [
        "2026-12-29_090000.partial: not finished, cannot be restored",
        `2026-12-28_141233: made 2026-12-28 14:12, project ${REF}, poems 12, authors 2, pictures 9`,
        "2026-12-28_1412: no manifest, restored by hand only (docs/pre-deploy-checklist.md, section 8)",
      ],
    });
    expect(mac.state.isOpen).toBe(false);
  });

  it("says how many pictures the project had already lost", async () => {
    const mac = setUp();
    addDisk(mac, ["2026-12-28_141233"]);
    addManifest(mac, "2026-12-28_141233", { lostPictures: ["author-photos/a/b.png"] });
    const result = await list(mac);

    expect(result.lines[0]).toContain("pictures 9, 1 lost before the backup");
  });

  it.each([
    ["is damaged", "{"],
    ["comes from a later version", '{ "version": 2 }'],
  ])("offers no restore of a backup whose manifest %s", async (_case, text) => {
    const mac = setUp();
    addDisk(mac, ["2026-12-28_141233"]);
    writeFileSync(join(mac.state.mountPoint, "2026-12-28_141233", "manifest.json"), text);
    const result = await list(mac);

    expect(result.lines[0]).toContain("no manifest");
  });

  it("starts nothing but the disk's own tools and changes nothing on it", async () => {
    const mac = setUp({ docker: false });
    addDisk(mac, ["2026-12-28_1412"]);
    await list(mac);

    const programs = mac.io.spawn.mock.calls.map(([command]) => command);
    expect(new Set(programs)).toEqual(new Set(["hdiutil", "plutil"]));
    expect(readdirSync(mac.state.mountPoint)).toEqual(["2026-12-28_1412"]);
  });

  it("creates no disk when there is none", async () => {
    const mac = setUp();
    const result = await list(mac);

    expect(result.ok).toBe(true);
    expect(result.lines[0]).toContain("npm run db:backup");
    expect(mac.started()).toEqual([]);
    expect(existsSync(mac.state.image)).toBe(false);
  });

  it("says the same for an empty disk", async () => {
    const mac = setUp();
    addDisk(mac, [".fseventsd"]);
    const result = await list(mac);

    expect(result.ok).toBe(true);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]).toContain("there is no backup yet");
  });

  it("does not take a refused password for an empty disk", async () => {
    const mac = setUp({ password: false });
    addDisk(mac, ["2026-12-28_1412"]);
    const result = await list(mac);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual(["the backup disk was not opened: check its password and run the command again"]);
  });
});

describe("db-list.mjs", () => {
  it("exits zero in a home folder with no disk", () => {
    const script = fileURLToPath(new URL("../db-list.mjs", import.meta.url));
    const home = mkdtempSync(join(tmpdir(), "database-backup-"));
    roots.push(home);
    const result = spawnSync(process.execPath, [script], { env: { PATH: home, HOME: home }, encoding: "utf8" });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("db:list: there is no backup yet");
    expect(result.stderr).toBe("");
  });
});

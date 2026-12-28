// @vitest-environment node
// implements FR-1, FR-2, NFR-1, NFR-2, NFR-3 of database-backup-commands
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { checkChosenBackup } from "../database/check-backup.mjs";
import { makeBackup, runBackup } from "../database/make-backup.mjs";
import { runSupabase } from "../database/supabase-cli.mjs";
import {
  BACKUP_NAME,
  EMAIL,
  FILES,
  ILLUSTRATION,
  LEFTOVER,
  MIGRATIONS,
  NOW,
  PHOTO,
  REF,
  createMac,
  dataDump,
} from "./database-fixtures.mjs";

const OTHER_REF = "zyxwvutsrqponmlkjihg";
const UNFINISHED = `${BACKUP_NAME}.partial`;
const DUMP_FILES = ["roles.sql", "schema.sql", "data.sql"];

const roots = [];

function setUp(overrides) {
  const mac = createMac(overrides);
  roots.push(mac.state.root);
  return mac;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

function backUp(mac, readLinkedRefFile = () => REF) {
  return runBackup(mac.io, { image: mac.state.image, readLinkedRefFile });
}

function openedDisk(mac) {
  return mac.started().some((line) => line.startsWith("hdiutil"));
}

function readManifest(mac) {
  const text = readFileSync(join(mac.state.mountPoint, BACKUP_NAME, "manifest.json"), "utf8");
  return JSON.parse(text);
}

describe("db:backup", () => {
  it("creates the encrypted disk on the first run and leaves one whole backup on it, closed", async () => {
    const mac = setUp();
    const result = await backUp(mac);

    expect(result).toEqual({
      ok: true,
      lines: [`backup ${BACKUP_NAME} is complete: poems 2, authors 1, pictures 2`],
    });
    const created = mac.started().find((line) => line.startsWith("hdiutil create"));
    expect(created).toContain("-encryption AES-256");
    expect(readdirSync(mac.state.mountPoint)).toEqual([BACKUP_NAME]);
    const folder = join(mac.state.mountPoint, BACKUP_NAME);
    for (const file of DUMP_FILES) expect(existsSync(join(folder, file))).toBe(true);
    // A leftover file is in the backup too, though the numbers do not count it.
    for (const { bucket, path, content } of FILES) {
      expect(readFileSync(join(folder, bucket, path), "utf8")).toBe(content);
    }
    expect(mac.state.isOpen).toBe(false);
  });

  it("writes down when, from where, with which structure and how much", async () => {
    const mac = setUp();
    await backUp(mac);

    expect(readManifest(mac)).toEqual({
      version: 1,
      createdAt: NOW.toISOString(),
      projectRef: REF,
      migrations: MIGRATIONS,
      numbers: { poems: 2, authors: 1, pictures: 2 },
      rows: {
        "auth.users": 1,
        "public.author_profiles": 2,
        "public.poems": 2,
        "public.violation_cases": 0,
        "storage.objects": FILES.length,
      },
      lostPictures: [],
    });
  });

  it("adds a second folder on the next run and leaves the first as it was", async () => {
    const mac = setUp();
    await backUp(mac);
    const firstManifest = readManifest(mac);
    mac.io.now = () => new Date(NOW.getTime() + 60_000);
    mac.state.dump = dataDump({ files: [PHOTO] });
    const result = await backUp(mac);

    expect(result.ok).toBe(true);
    expect(readdirSync(mac.state.mountPoint)).toEqual([BACKUP_NAME, "2026-12-28_141333"]);
    expect(readManifest(mac)).toEqual(firstManifest);
    const attached = mac.started().filter((line) => line.startsWith("hdiutil attach"));
    expect(attached).toEqual([`hdiutil attach ${mac.state.image}`]);
  });

  it("leaves the disk open when the owner had it open, and says so", async () => {
    const mac = setUp({ isOpen: true });
    mkdirSync(mac.state.mountPoint);
    const result = await backUp(mac);

    expect(result.ok).toBe(true);
    expect(result.lines.at(-1)).toContain("stays open");
    expect(mac.state.isOpen).toBe(true);
  });

  it("only reads the hosted project, always by its name", async () => {
    const mac = setUp();
    mac.io.env = { SUPABASE_PROJECT_ID: REF, HOME: "/home/owner" };
    await backUp(mac, () => OTHER_REF);

    const calls = mac.io.spawn.mock.calls.filter(([command]) => command === "npx");
    for (const [, words, options] of calls) {
      expect(words.slice(0, 2)).toEqual(["--no", "supabase"]);
      expect(words).toContain(`--remote=${REF}`);
      expect(options.env).toEqual({ SUPABASE_PROJECT_ID: REF, HOME: "/home/owner" });
    }
    const actions = calls.map(([, words]) => words.slice(2, 4).join(" "));
    expect(new Set(actions)).toEqual(new Set(["migration list", "db dump", "storage cp"]));
    const uploads = calls.filter(([, words]) => words[3] === "cp" && !words.some((word) => word.startsWith("ss:///")));
    expect(uploads).toEqual([]);
  });

  it("writes to the open disk only", async () => {
    const mac = setUp();
    await backUp(mac);

    expect(readdirSync(mac.state.root).sort()).toEqual(["Backups.sparsebundle", "volume"]);
    const dumps = mac.started().filter((line) => line.includes("db dump"));
    for (const line of dumps) expect(line).toContain(`--file ${mac.state.mountPoint}/`);
  });
});

describe("db:backup, before the disk is opened", () => {
  it.each([
    ["no project is linked", () => undefined],
    ["the link is not a project ref", () => "../other"],
  ])("stops when %s", async (_case, readLinkedRefFile) => {
    const mac = setUp();
    const result = await backUp(mac, readLinkedRefFile);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("npx supabase link --project-ref");
    expect(mac.started()).toEqual([]);
  });

  it("stops when Docker is not running", async () => {
    const mac = setUp({ docker: false });
    const result = await backUp(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("start Docker");
    expect(openedDisk(mac)).toBe(false);
  });

  it("stops when the migration list cannot be read", async () => {
    const mac = setUp({ migrationsFail: true });
    const result = await backUp(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("migration list");
    expect(openedDisk(mac)).toBe(false);
  });
});

describe("db:backup, when something fails", () => {
  function expectUnfinished(mac, result) {
    expect(result.ok).toBe(false);
    expect(result.lines.at(-1)).toContain(UNFINISHED);
    expect(readdirSync(mac.state.mountPoint)).toEqual([UNFINISHED]);
    expect(existsSync(join(mac.state.mountPoint, UNFINISHED, "manifest.json"))).toBe(false);
    expect(mac.state.isOpen).toBe(false);
  }

  const STEPS = [
    ["roles", "roles.sql", "--role-only"],
    ["structure", "schema.sql", ""],
    ["data", "data.sql", "--data-only"],
  ];

  it.each(STEPS)("names the %s dump that failed and starts no later one", async (step, file) => {
    const mac = setUp({ brokenDumps: [file] });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    expect(result.lines[0]).toMatch(new RegExp(`^${step}: .*npx supabase db dump .*--remote=${REF}$`));
    const dumps = mac.started().filter((line) => line.includes("db dump"));
    expect(dumps).toHaveLength(DUMP_FILES.indexOf(file) + 1);
  });

  it.each(STEPS)("treats an empty %s dump as a failed one", async (step, file) => {
    const mac = setUp({ emptyDumps: [file] });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    expect(result.lines[0]).toContain(`${step}: the dump failed`);
  });

  it("sends the owner's own run of a dump nowhere, so readers' data does not reach the screen", async () => {
    const mac = setUp({ brokenDumps: ["data.sql"] });
    const result = await backUp(mac);

    expect(result.lines[0]).toContain("--file /dev/null");
  });

  it.each([
    ["has no poems table", "RESET ALL;\n", "public.poems"],
    ["is cut short", dataDump().slice(0, -80), "cut short"],
  ])("refuses a data dump that %s", async (_case, dump, reason) => {
    const mac = setUp({ dump });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    expect(result.lines[0]).toContain(reason);
  });

  it("names a picture that could not be copied, after trying it once more", async () => {
    const mac = setUp({ brokenPaths: [ILLUSTRATION.path] });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    expect(result.lines[0]).toBe(`poem-illustrations: ${ILLUSTRATION.path} could not be copied`);
    expect(result.lines[1]).toContain(`npx supabase storage ls -r ss:///poem-illustrations`);
    const again = mac.started().filter((line) => line.includes(`cp ss:///poem-illustrations/${ILLUSTRATION.path}`));
    expect(again).toHaveLength(1);
  });

  it("refuses a picture of another size than the project recorded", async () => {
    const files = [PHOTO, { ...ILLUSTRATION, content: "cut" }, LEFTOVER];
    const mac = setUp({ hostedFiles: files });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    expect(result.lines[0]).toContain(ILLUSTRATION.path);
  });

  it.each([
    ["was copied", [PHOTO]],
    ["was not copied", []],
  ])("refuses a picture whose size the project never recorded, when it %s", async (_case, hostedFiles) => {
    const dump = dataDump({ files: [PHOTO] }).replace(/\{.*\}/, "\\N");
    const mac = setUp({ dump, hostedFiles });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    expect(result.lines[0]).toContain(PHOTO.path);
  });

  it("copies nothing to a path that leads out of the backup", async () => {
    const outside = { bucket: "author-photos", path: "../../../outside.png", content: "x" };
    const mac = setUp({ dump: dataDump({ files: [outside] }), hostedFiles: [] });
    const result = await backUp(mac);

    expectUnfinished(mac, result);
    const single = mac.started().filter((line) => line.includes("outside.png"));
    expect(single).toEqual([]);
  });

  it("saves the other pictures when one stops the copy of its bucket", async () => {
    const mac = setUp({ stopsCopy: ILLUSTRATION.path });
    const result = await backUp(mac);

    // Copied one by one after the bucket's own copy broke off.
    expect(result.ok).toBe(true);
    const folder = join(mac.state.mountPoint, BACKUP_NAME, "poem-illustrations");
    expect(existsSync(join(folder, ILLUSTRATION.path))).toBe(true);
    expect(existsSync(join(folder, LEFTOVER.path))).toBe(true);
  });

  it("starts no copy of an empty bucket", async () => {
    const files = [ILLUSTRATION];
    const mac = setUp({ dump: dataDump({ files }), hostedFiles: files });
    const result = await backUp(mac);

    expect(result.ok).toBe(true);
    expect(mac.started().some((line) => line.includes("author-photos"))).toBe(false);
  });

  it("prints none of the programs' own error text", async () => {
    const broken = [
      { migrationsFail: true },
      { brokenDumps: ["data.sql"] },
      { brokenPaths: [PHOTO.path] },
      { password: false },
      { closes: false },
    ];
    for (const overrides of broken) {
      const mac = setUp(overrides);
      const result = await backUp(mac);
      const printed = [...mac.reported, ...result.lines].join("\n");

      expect(result.ok).toBe(false);
      expect(printed).not.toContain("secret");
      expect(printed).not.toContain(EMAIL);
    }
  });
});

describe("the backup disk", () => {
  it("is not taken for open because a folder has its name", async () => {
    const mac = setUp({ password: false });
    mkdirSync(mac.state.mountPoint);
    const result = await backUp(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("was not opened");
    expect(readdirSync(mac.state.mountPoint)).toEqual([]);
  });

  it("fails the run when it does not close, though the backup is whole", async () => {
    const mac = setUp({ closes: false });
    const result = await backUp(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain("is complete");
    expect(result.lines[1]).toContain("still open");
    expect(result.lines[1]).toContain(`hdiutil detach "${mac.state.mountPoint}"`);
  });

  it("is closed after an unexpected error, which is named by its code only", async () => {
    const mac = setUp();
    // The folder of this very second is already there, so it cannot be made.
    mkdirSync(join(mac.state.mountPoint, UNFINISHED), { recursive: true });
    const result = await backUp(mac);

    expect(result).toEqual({ ok: false, lines: ["stopped by an unexpected error (EEXIST)"] });
    expect(mac.state.isOpen).toBe(false);
  });
});

describe("makeBackup", () => {
  // Checks with test data copy the local stack, so they need no hosted project and leave the owner's disk alone.
  it("copies the local stack without naming a hosted project", () => {
    const mac = setUp();
    mkdirSync(mac.state.mountPoint);
    const { mountPoint } = mac.state;
    const backup = makeBackup(mac.io, { source: { kind: "local" }, projectRef: "local", migrations: [], mountPoint });

    expect(backup).toEqual({ ok: true, name: BACKUP_NAME, numbers: { poems: 2, authors: 1, pictures: 2 } });
    expect(mac.started().filter((line) => line.includes("--remote"))).toEqual([]);
  });
});

describe("checkChosenBackup", () => {
  async function makeOne() {
    const mac = setUp();
    await backUp(mac);
    const folder = join(mac.state.mountPoint, BACKUP_NAME);
    return { folder, manifest: readManifest(mac) };
  }

  it("accepts a backup as it was made", async () => {
    const { folder, manifest } = await makeOne();

    expect(checkChosenBackup(folder, manifest).ok).toBe(true);
  });

  it("names a picture that was lost or damaged later", async () => {
    const { folder, manifest } = await makeOne();
    rmSync(join(folder, PHOTO.bucket, PHOTO.path));
    writeFileSync(join(folder, ILLUSTRATION.bucket, ILLUSTRATION.path), "cut");

    expect(checkChosenBackup(folder, manifest)).toEqual({
      ok: false,
      lines: [
        `author-photos: ${PHOTO.path} is missing or damaged`,
        `poem-illustrations: ${ILLUSTRATION.path} is missing or damaged`,
      ],
    });
  });

  it("accepts a picture that the manifest names as lost before the backup, and no other", async () => {
    const { folder, manifest } = await makeOne();
    rmSync(join(folder, PHOTO.bucket, PHOTO.path));
    const known = { ...manifest, lostPictures: [`${PHOTO.bucket}/${PHOTO.path}`] };
    expect(checkChosenBackup(folder, known).ok).toBe(true);

    rmSync(join(folder, LEFTOVER.bucket, LEFTOVER.path));
    const result = checkChosenBackup(folder, known);
    expect(result.lines).toEqual([`poem-illustrations: ${LEFTOVER.path} is missing or damaged`]);
  });

  it("notices a data file that lost whole tables or rows", async () => {
    const { folder, manifest } = await makeOne();
    const file = join(folder, "data.sql");
    const text = readFileSync(file, "utf8");
    const withoutLastPoem = text.replace(/^poem-2.*\n/m, "");
    writeFileSync(file, withoutLastPoem.slice(0, withoutLastPoem.indexOf('COPY "public"."violation_cases"')));
    const result = checkChosenBackup(folder, manifest);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      "data: public.poems should have 2 rows, found 1",
      "data: public.violation_cases should have 0 rows, found no table",
      "data: storage.objects should have 3 rows, found no table",
    ]);
  });

  it.each(DUMP_FILES)("notices a lost %s", async (name) => {
    const { folder, manifest } = await makeOne();
    rmSync(join(folder, name));

    expect(checkChosenBackup(folder, manifest).lines[0]).toContain(`${name} is missing`);
  });
});

describe("runSupabase", () => {
  it("names no hosted project for the local stack, not even through the environment", () => {
    const mac = setUp();
    mac.io.env = { SUPABASE_PROJECT_ID: REF };
    const command = ["storage", "cp", "-r", "ss:///author-photos", join(mac.state.root, "copy")];
    runSupabase(mac.io, { kind: "local" }, command);

    const [[, words, options]] = mac.io.spawn.mock.calls;
    expect(words).toEqual(["--no", "supabase", ...command]);
    expect(options.env).toEqual({});
  });

  it("starts nothing for a target it does not know", () => {
    const mac = setUp();

    expect(() => runSupabase(mac.io, { kind: "production" }, ["db", "dump"])).toThrow(TypeError);
    expect(mac.started()).toEqual([]);
  });

  it("stays on the CLI major whose default target is the local stack", () => {
    const packageFile = new URL("../../package.json", import.meta.url);
    const { devDependencies } = JSON.parse(readFileSync(packageFile, "utf8"));

    // Before moving this to a new major, check what a command without `--remote` acts on there.
    expect(devDependencies.supabase).toMatch(/^\^3\./);
  });
});

describe("db-backup.mjs", () => {
  it("exits non-zero and prints the reason when a tool is missing", () => {
    const script = fileURLToPath(new URL("../db-backup.mjs", import.meta.url));
    const emptyFolder = mkdtempSync(join(tmpdir(), "database-backup-"));
    roots.push(emptyFolder);
    // No Docker on this PATH, and a home folder with no disk in it.
    const env = { PATH: emptyFolder, HOME: emptyFolder, SUPABASE_PROJECT_ID: REF };
    const result = spawnSync(process.execPath, [script], { env, encoding: "utf8" });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("db:backup: Docker is not running");
    expect(readdirSync(emptyFolder)).toEqual([]);
  });
});

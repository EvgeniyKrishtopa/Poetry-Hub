// @vitest-environment node
// implements FR-5, FR-7, NFR-1, NFR-3 of database-backup-commands
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { runBackup } from "../database/make-backup.mjs";
import { confirmByTyping } from "../database/prompts.mjs";
import { runPull } from "../database/pull.mjs";
import {
  BACKUP_NAME,
  EMAIL,
  ILLUSTRATION,
  MIGRATIONS,
  NOW,
  PHOTO,
  REF,
  createMac,
  createTerminal,
} from "./database-fixtures.mjs";

const UNFINISHED = `${BACKUP_NAME}.partial`;
const QUESTION = "type yes to go on: ";
const UNCHANGED = "the local data was not changed";
const RESTORE_AGAIN = `npm run db:restore -- --target local --backup ${BACKUP_NAME}`;
const TEST_DATA_BACK = "to bring the test data back, run: npx supabase db reset";
const DUMPS = ["hosted db dump", "hosted db dump", "hosted db dump"];
const COPIES = ["hosted storage cp", "hosted storage cp"];
const BACKUP_STEPS = ["hosted migration list", ...DUMPS, ...COPIES];
const CHECKS = ["supabase --version", "status"];
const ONE_DAY_MS = 86_400_000;
const EXECUTABLE = { mode: 0o755 };

const roots = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

function setUp({ answer = "yes", isTTY, ...overrides } = {}) {
  const mac = createMac(overrides);
  roots.push(mac.state.root);
  mac.io.terminal = createTerminal({ answer, isTTY });
  return mac;
}

function pull(mac, { readLinkedRefFile = () => REF, repoVersions = MIGRATIONS } = {}) {
  return runPull(mac.io, { image: mac.state.image, readLinkedRefFile, readRepoVersions: () => repoVersions });
}

function describeStep([command, words, options]) {
  if (command === "docker" && options.input?.includes("truncate")) return "local load";
  if (command !== "npx") return undefined;
  const action = words.slice(2, 4).join(" ");
  if (CHECKS.includes(action)) return undefined;
  const isHosted = words.includes(`--remote=${REF}`);
  return `${isHosted ? "hosted" : "local"} ${action}`;
}

/** What was started at the hosted project and at the local stack, in order, without the checks before the question. */
function steps(mac) {
  const described = mac.io.spawn.mock.calls.map(describeStep);
  return described.filter((step) => step !== undefined);
}

function openedDisk(mac) {
  return mac.started().filter((line) => /^hdiutil (create|attach)/.test(line));
}

describe("db:pull", () => {
  it("says what will be erased, asks, then backs the hosted project up and restores that backup locally", async () => {
    const mac = setUp();
    const result = await pull(mac);

    expect(mac.reported[0]).toBe(
      `all local accounts, poems and pictures will be erased and replaced with those of project ${REF}`,
    );
    expect(mac.io.terminal.output.read()).toBe(QUESTION);
    const restoreSteps = ["local db reset", "local load", "local migration up", "local storage cp", "local storage cp"];
    expect(steps(mac)).toEqual([...BACKUP_STEPS, ...restoreSteps]);
    expect(result).toEqual({
      ok: true,
      lines: [
        `backup ${BACKUP_NAME} is restored locally: poems 2, authors 1, pictures 2`,
        expect.stringContaining("shows old pages from its cache"),
        TEST_DATA_BACK,
      ],
    });
    expect(mac.state.targetFiles.map((file) => file.path)).toEqual([PHOTO.path, ILLUSTRATION.path]);
  });

  it("opens the disk once for both halves and closes it, with the backup kept", async () => {
    const mac = setUp();
    await pull(mac);

    expect(openedDisk(mac)).toHaveLength(1);
    expect(mac.state.isOpen).toBe(false);
    expect(readdirSync(mac.state.mountPoint)).toEqual([BACKUP_NAME]);
    expect(mac.reported).toContain(`backup ${BACKUP_NAME} is complete`);
  });

  it("restores the backup it has just made, not an older one of the disk", async () => {
    const mac = setUp();
    await runBackup(mac.io, { image: mac.state.image, readLinkedRefFile: () => REF });
    mac.io.now = () => new Date(NOW.getTime() + ONE_DAY_MS);
    mac.state.dump = mac.state.dump.replace("first line", "a newer line");
    mac.io.spawn.mockClear();
    const result = await pull(mac);

    expect(result.lines[0]).toContain("backup 2026-12-29_141233 is restored locally");
    const load = mac.io.spawn.mock.calls.find((call) => describeStep(call) === "local load");
    const [, , options] = load;
    expect(options.input).toContain("a newer line");
  });
});

describe("db:pull, before the question", () => {
  it.each([
    ["the local stack is stopped", { stack: false }, {}, "npx supabase start"],
    ["Docker is stopped", { docker: false }, {}, "start Docker"],
    ["the CLI is an old one", { cliVersion: "2.109.0" }, {}, "npm ci"],
    ["no project is linked", {}, { readLinkedRefFile: () => undefined }, "npx supabase link --project-ref"],
  ])("stops when %s", async (_case, overrides, options, advice) => {
    const mac = setUp(overrides);
    const result = await pull(mac, options);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(advice);
    expect(mac.io.terminal.output.read()).toBeNull();
    expect(steps(mac)).toEqual([]);
    expect(openedDisk(mac)).toEqual([]);
  });
});

describe("db:pull, without a clear yes", () => {
  it.each(["no", "YES", "yes ", "y", ""])("makes no backup and changes nothing after '%s'", async (answer) => {
    const mac = setUp({ answer });
    const result = await pull(mac);

    expect(result).toEqual({ ok: false, lines: ["the answer was not yes", UNCHANGED] });
    expect(steps(mac)).toEqual([]);
    expect(openedDisk(mac)).toEqual([]);
  });

  it("takes no answer from a pipe or a file", async () => {
    const mac = setUp({ isTTY: false });
    const result = await pull(mac);

    expect(result).toEqual({ ok: false, lines: [expect.stringContaining("in a terminal"), UNCHANGED] });
    expect(steps(mac)).toEqual([]);
    expect(openedDisk(mac)).toEqual([]);
  });
});

describe("db:pull, when a step fails", () => {
  it.each([
    ["the migration list cannot be read", { migrationsFail: true }, "migration list"],
    ["a dump fails", { brokenDumps: ["data.sql"] }, "data: the dump failed"],
    ["a picture cannot be copied", { brokenPaths: [PHOTO.path] }, `${PHOTO.path} could not be copied`],
  ])("leaves the local data alone when %s", async (_case, overrides, reason) => {
    const mac = setUp(overrides);
    const result = await pull(mac);

    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(reason);
    expect(result.lines.at(-1)).toBe(UNCHANGED);
    const localSteps = steps(mac).filter((step) => step.startsWith("local"));
    expect(localSteps).toEqual([]);
    expect(mac.state.isOpen).toBe(false);
  });

  it.each([
    ["is not opened", { password: false }, "was not opened"],
    ["is not encrypted", { encrypted: false }, "not encrypted"],
  ])("changes nothing and says so when the disk %s", async (_case, overrides, reason) => {
    const mac = setUp(overrides);
    const result = await pull(mac);

    expect(result).toEqual({ ok: false, lines: [expect.stringContaining(reason), UNCHANGED] });
    expect(steps(mac)).toEqual(["hosted migration list"]);
  });

  it("makes no backup when this checkout is older than the hosted project, and names the migration", async () => {
    const mac = setUp();
    const [known, missing] = MIGRATIONS;
    const result = await pull(mac, { repoVersions: [known] });

    expect(result).toEqual({
      ok: false,
      lines: [`this checkout is too old, it has no migration ${missing}: update it first`, UNCHANGED],
    });
    expect(steps(mac)).toEqual(["hosted migration list"]);
    expect(openedDisk(mac)).toEqual([]);
  });

  it("changes nothing and says so when the backup stops on an unexpected error", async () => {
    const mac = setUp();
    // The folder of this very second is already there, so it cannot be made.
    mkdirSync(join(mac.state.mountPoint, UNFINISHED), { recursive: true });
    const result = await pull(mac);

    expect(result).toEqual({ ok: false, lines: ["stopped by an unexpected error (EEXIST)", UNCHANGED] });
    expect(steps(mac)).toEqual(["hosted migration list"]);
    expect(mac.state.isOpen).toBe(false);
  });

  it.each([
    [
      "the local database is not built again",
      { brokenActions: ["db reset"] },
      ["local db reset"],
      [expect.stringContaining("could not be built again"), `once that is solved, run the restore again: ${RESTORE_AGAIN}`],
    ],
    [
      "a later migration fails",
      { brokenActions: ["migration up"] },
      ["local db reset", "local load", "local migration up"],
      [expect.stringContaining("later migrations: one failed"), expect.stringContaining("on the older structure")],
    ],
    [
      "the database refuses a row",
      { refusedStep: 2 },
      ["local db reset", "local load"],
      [expect.stringContaining("refused by the database"), "the local database is empty now"],
    ],
  ])("says what became of the local data when %s", async (_case, overrides, localSteps, lines) => {
    const mac = setUp(overrides);
    const result = await pull(mac);

    expect(result.ok).toBe(false);
    expect(result.lines).toEqual(expect.arrayContaining([...lines, TEST_DATA_BACK]));
    expect(result.lines).not.toContain(UNCHANGED);
    expect(steps(mac)).toEqual([...BACKUP_STEPS, ...localSteps]);
    expect(readdirSync(mac.state.mountPoint)).toEqual([BACKUP_NAME]);
    expect(mac.state.isOpen).toBe(false);
  });

  it("names the restore that finishes the work, so no second backup is needed", async () => {
    for (const overrides of [{ connectionLost: true }, { brokenUploads: [PHOTO.path] }]) {
      const mac = setUp(overrides);
      const result = await pull(mac);

      expect(result.ok).toBe(false);
      expect(result.lines.join("\n")).toContain(RESTORE_AGAIN);
      expect(readdirSync(mac.state.mountPoint)).toEqual([BACKUP_NAME]);
    }
  });

  it("leaves an unfinished backup marked as such", async () => {
    const mac = setUp({ brokenDumps: ["schema.sql"] });
    await pull(mac);

    expect(readdirSync(mac.state.mountPoint)).toEqual([UNFINISHED]);
  });

  it("prints none of the programs' own error text", async () => {
    const broken = [{ brokenDumps: ["data.sql"] }, { refusedStep: 2 }, { brokenActions: ["db reset"] }];
    for (const overrides of broken) {
      const mac = setUp(overrides);
      const result = await pull(mac);
      const printed = [...mac.reported, ...result.lines].join("\n");

      expect(result.ok).toBe(false);
      expect(printed).not.toContain("secret");
      expect(printed).not.toContain(EMAIL);
    }
  });
});

describe("confirmByTyping", () => {
  it("goes on after exactly the expected word", async () => {
    const terminal = createTerminal({ answer: REF });

    expect(await confirmByTyping({ terminal }, REF)).toEqual({ ok: true });
    expect(terminal.output.read()).toBe(`type ${REF} to go on: `);
  });

  it("treats leaving with Ctrl+D as another answer", async () => {
    const terminal = createTerminal({});

    expect(await confirmByTyping({ terminal }, "yes")).toEqual({ ok: false, lines: ["the answer was not yes"] });
    // The message that follows starts on its own line.
    expect(terminal.output.read()).toBe(`${QUESTION}\n`);
  });

  it("does not ask without a terminal", async () => {
    const terminal = createTerminal({ answer: "yes", isTTY: false });
    const result = await confirmByTyping({ terminal }, "yes");

    expect(result.ok).toBe(false);
    expect(terminal.output.read()).toBeNull();
  });
});

describe("db-pull.mjs", () => {
  it("refuses an answer from a pipe, exits non-zero and has started nothing but its checks", () => {
    const script = fileURLToPath(new URL("../db-pull.mjs", import.meta.url));
    const folder = mkdtempSync(join(tmpdir(), "database-backup-"));
    roots.push(folder);
    const calls = join(folder, "calls");
    // Stand-ins that write down how they were called and answer like a running Docker and CLI 3.
    const tool = `#!/bin/sh\necho "$0 $@" >> "${calls}"\necho 3.7.0\n`;
    for (const name of ["docker", "npx"]) writeFileSync(join(folder, name), tool, EXECUTABLE);
    const env = { PATH: folder, HOME: folder, SUPABASE_PROJECT_ID: REF };
    const result = spawnSync(process.execPath, [script], { env, input: "yes\n", encoding: "utf8" });

    expect(result.status).toBe(1);
    expect(result.stdout).toContain("db:pull: all local accounts, poems and pictures will be erased");
    expect(result.stderr).toBe(
      `db:pull: the command asks a question: run it in a terminal\ndb:pull: ${UNCHANGED}\n`,
    );
    const called = readFileSync(calls, "utf8").replaceAll(`${folder}/`, "");
    expect(called).toBe("docker info\nnpx --no -- supabase --version\nnpx --no supabase status\n");
  });
});

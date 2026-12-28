// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { backup, list, pull, restore, restoreSite } from "../database/backups.mjs";
import { buildLocalSql, buildSiteSql, listPictures } from "../database/dump.mjs";

const REF = "abcdefghijklmnopqrst";
const REMOTE = `--remote=${REF}`;
const EMAIL = "reader@real-mail.test";
const OLD_BACKUP = "2026-12-20_100000";
const PHOTO = "author-1/photo.jpg";
const DELETED_PHOTO = "author-2/deleted.jpg";
const PASSWORD = "database-password";
const DONE = { status: 0 };
const FAILED = { status: 1 };

function table(name, columns, ...rows) {
  const [schema, tableName] = name.split(".");
  const columnList = columns.map((column) => `"${column}"`).join(", ");
  const lines = rows.map((row) => row.join("\t"));
  return [`COPY "${schema}"."${tableName}" (${columnList}) FROM stdin;`, ...lines, "\\.", ""].join("\n");
}

const METADATA = JSON.stringify({ size: 5, mimetype: "image/jpeg", cacheControl: "max-age=3600" });
const DUMP = [
  "SET row_security = off;",
  table("auth.users", ["id", "email"], ["user-1", EMAIL]),
  table("auth.identities", ["provider_id", "user_id"], ["google-1", "user-1"]),
  table("auth.sessions", ["id"], ["session-1"]),
  table("auth.mfa_factors", ["secret"], ["totp-secret"]),
  table("public.poems", ["id", "text"], ["poem-1", "first\\nsecond"], ["poem-2", "\\\\."]),
  table("public.violation_cases", ["id"]),
  table("public.banned_emails", ["email_hash"], ["hash-1"]),
  table(
    "storage.objects",
    ["bucket_id", "name", "metadata"],
    ["author-photos", PHOTO, METADATA],
    ["author-photos", "author-1/broken-off.jpg", "\\N"],
  ),
].join("\n");

let root;
let disk;
let io;
/** What fails: a part of a started command's line. */
let broken;
let started;
let loadedSql;
let psqlOptions;
let answers;

function save(folder, path, content) {
  mkdirSync(join(folder, path, ".."), { recursive: true });
  writeFileSync(join(folder, path), content);
}

function spawn(command, words, options) {
  const line = [command, ...words].join(" ");
  started.push(line);
  if (broken !== undefined && line.includes(broken)) return FAILED;
  if (words[0] === "attach") {
    const mountPoint = words[words.indexOf("-mountpoint") + 1];
    rmdirSync(mountPoint);
    symlinkSync(disk, mountPoint);
  }
  if (words[0] === "detach") unlinkSync(words[1]);
  if (line.includes(" db dump ")) writeFileSync(words[words.indexOf("--file") + 1], DUMP);
  if (line.includes(" storage cp -r ")) save(words[6], PHOTO, "photo");
  if (command === "docker") {
    loadedSql = options.input;
    psqlOptions = options;
  }
  if (command === "bash") return { status: 0, stdout: answers.shift() };
  return DONE;
}

function startedWith(part) {
  return started.filter((line) => line.includes(part));
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "database-backups-"));
  disk = join(root, "disk");
  save(join(disk, OLD_BACKUP), "data.sql", DUMP);
  save(join(disk, OLD_BACKUP), join("author-photos", PHOTO), "photo");
  broken = undefined;
  started = [];
  loadedSql = undefined;
  answers = [REF, PASSWORD];
  const poolerUrl = `postgresql://postgres.${REF}:[YOUR-PASSWORD]@aws-0.pooler.supabase.com:5432/postgres\n`;
  io = { spawn, report: vi.fn(), readPoolerUrl: () => poolerUrl };
  vi.stubEnv("SUPABASE_PROJECT_ID", REF);
});

afterEach(() => {
  expect(startedWith("hdiutil detach")).toHaveLength(broken === "attach" ? 0 : startedWith("hdiutil attach").length);
  rmSync(root, { recursive: true });
  vi.unstubAllEnvs();
});

describe("db:backup", () => {
  it("copies the hosted database and pictures into a new folder on the disk", () => {
    backup(io);

    const [name] = readdirSync(disk).filter((folder) => folder !== OLD_BACKUP);
    expect(name).toMatch(/^\d{4}-\d{2}-\d{2}_\d{6}$/);
    expect(readdirSync(join(disk, name)).sort()).toEqual(["author-photos", "data.sql", "roles.sql", "schema.sql"]);
    expect(existsSync(join(disk, name, "author-photos", PHOTO))).toBe(true);
    expect(startedWith("supabase").every((line) => line.includes(REMOTE))).toBe(true);
  });

  it.each([
    ["a dump", "--data-only", "this command failed"],
    ["the copy of a bucket", "storage cp", "this command failed"],
  ])("leaves the folder marked as unfinished when %s fails", (_case, part, message) => {
    broken = part;

    expect(() => backup(io)).toThrow(message);
    expect(readdirSync(disk).filter((name) => name.endsWith(".partial"))).toHaveLength(1);
  });

  it("is not complete without every picture in its full size", () => {
    io.spawn = (command, words, options) => {
      const result = spawn(command, words, options);
      if (words.includes("-r")) save(words[6], PHOTO, "cut");
      return result;
    };

    expect(() => backup(io)).toThrow(PHOTO);
  });

  it("copies nothing when the disk does not open", () => {
    broken = "attach";

    expect(() => backup(io)).toThrow("hdiutil attach");
    expect(startedWith("supabase")).toEqual([]);
  });
});

describe("db:list", () => {
  it("shows the backups, newest first", () => {
    mkdirSync(join(disk, "2026-12-27_100000.partial"));
    mkdirSync(join(disk, ".fseventsd"));
    list(io);

    expect(io.report.mock.calls.flat()).toEqual(["2026-12-27_100000.partial", OLD_BACKUP]);
  });
});

describe("db:restore", () => {
  it("replaces the local data and pictures, and never names the hosted project", () => {
    restore(io, OLD_BACKUP);

    expect(startedWith("db reset --no-seed")).toHaveLength(1);
    expect(loadedSql).toBe(buildLocalSql(DUMP));
    const [upload] = startedWith("storage cp");
    expect(upload).toContain(`ss:///author-photos/${PHOTO} --content-type image/jpeg --cache-control max-age=3600`);
    expect(startedWith("--remote")).toEqual([]);
  });

  it.each([undefined, "2026-01-01_000000", "2026-12-27_100000.partial"])("changes nothing for the name %s", (name) => {
    save(join(disk, "2026-12-27_100000.partial"), "data.sql", DUMP);

    expect(() => restore(io, name)).toThrow("db:list");
    expect(startedWith("supabase")).toEqual([]);
  });
});

describe("db:pull", () => {
  it("makes a backup and restores that same one", () => {
    pull(io);

    const [name] = readdirSync(disk).filter((folder) => folder !== OLD_BACKUP);
    expect(startedWith("storage cp").at(-1)).toContain(`/${name}/author-photos/${PHOTO}`);
    expect(loadedSql).toBe(buildLocalSql(DUMP));
  });

  it.each(["supabase status", "db dump"])("keeps the local data when `%s` fails", (part) => {
    broken = part;

    expect(() => pull(io)).toThrow("this command failed");
    expect(startedWith("db reset")).toEqual([]);
  });
});

describe("db:restore-site", () => {
  beforeEach(() => {
    const deleted = `author-photos\t${DELETED_PHOTO}\t${METADATA}\n`;
    const dump = DUMP.replace(`author-photos\t${PHOTO}`, `${deleted}author-photos\t${PHOTO}`);
    writeFileSync(join(disk, OLD_BACKUP, "data.sql"), dump);
  });

  it("saves the site first, then replaces its data and brings back only the missing pictures", () => {
    restoreSite(io, OLD_BACKUP);

    const lastDump = started.findLastIndex((line) => line.includes(" db dump "));
    const load = started.findLastIndex((line) => line.startsWith("docker"));
    expect(load).toBeGreaterThan(lastDump);
    expect(started[load]).toContain(`host=aws-0.pooler.supabase.com port=5432 user=postgres.${REF}`);
    expect(loadedSql).toBe(buildSiteSql(DUMP));
    const uploads = startedWith("--content-type");
    expect(uploads).toHaveLength(1);
    expect(uploads[0]).toContain(DELETED_PHOTO);
    expect(uploads[0]).toContain(REMOTE);
    expect(startedWith("db reset")).toEqual([]);
  });

  it("hands the password over in the environment only", () => {
    restoreSite(io, OLD_BACKUP);

    expect(psqlOptions.env.PGPASSWORD).toBe(PASSWORD);
    expect(startedWith(PASSWORD)).toEqual([]);
  });

  it.each(["", "yes"])("changes nothing when the typed ref is `%s`", (answer) => {
    answers = [answer];

    expect(() => restoreSite(io, OLD_BACKUP)).toThrow("nothing was changed");
    expect(startedWith("docker")).toEqual([]);
    expect(startedWith("hdiutil")).toEqual([]);
  });

  it("refuses the saved address of another project", () => {
    io.readPoolerUrl = () => "postgresql://postgres.zzzzzzzzzzzzzzzzzzzz@aws-0.pooler.supabase.com:5432/postgres";

    expect(() => restoreSite(io, OLD_BACKUP)).toThrow("another project");
    expect(started).toEqual([]);
  });

  it.each([
    ["the site cannot be saved first", "db dump", OLD_BACKUP],
    ["the backup does not exist", undefined, "2026-01-01_000000"],
  ])("does not touch the site when %s", (_case, part, name) => {
    broken = part;

    expect(() => restoreSite(io, name)).toThrow();
    expect(loadedSql).toBe("select 1;");
    expect(startedWith("--content-type")).toEqual([]);
  });
});

describe("the data file", () => {
  it("is loaded in one transaction, without sessions, second factors and banned addresses", () => {
    const sql = buildLocalSql(DUMP);

    expect(sql).toMatch(/^begin;\n[\s\S]*\ncommit;\n$/);
    expect(sql).toContain("truncate auth.users, auth.identities, public.poems, public.violation_cases cascade;");
    expect(sql).toContain("poem-1\tfirst\\nsecond\npoem-2\t\\\\.\n\\.\n");
    expect(sql).not.toMatch(/session-1|totp-secret|hash-1/);
  });

  it("gets made-up addresses after its accounts are loaded", () => {
    const sql = buildLocalSql(DUMP);

    expect(sql.indexOf("update auth.users set email = id || '@example.test'")).toBeGreaterThan(sql.indexOf(EMAIL));
  });

  it("keeps real addresses, second factors and bans for the real site, and no session", () => {
    const sql = buildSiteSql(DUMP);

    expect(sql).toMatch(/^begin;\n[\s\S]*\ncommit;\n$/);
    for (const kept of [EMAIL, "totp-secret", "hash-1"]) expect(sql).toContain(kept);
    expect(sql).not.toMatch(/session-1|example\.test/);
    expect(sql).toContain("recovery_token = ''");
  });

  it("is refused when it was cut short", () => {
    const cut = DUMP.slice(0, DUMP.indexOf('COPY "storage"'));

    expect(() => listPictures(cut)).toThrow("not whole");
  });
});

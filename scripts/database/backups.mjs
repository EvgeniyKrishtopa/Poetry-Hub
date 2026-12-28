// What the four `db:*` commands do: docs/pre-deploy-checklist.md, section 8. Run by hand on the owner's Mac, never in CI.
// The Supabase CLI reads the hosted project when it gets `--remote`; without it, it acts on the local stack.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

import { REPOSITORY_ROOT, findLinkedRef, readLinkedRefFile } from "../hosted-config/local-project.mjs";
import { buildLoadSql, listPictures } from "./dump.mjs";

const BACKUP_IMAGE = join(homedir(), "Documents", "PoetryHubBackups.sparsebundle");
const DATABASE_CONTAINER = "supabase_db_Poetry-Hub";
const BUCKETS = ["author-photos", "poem-illustrations"];
const DATA_FILE = "data.sql";
const DUMPS = [
  { file: "roles.sql", flags: ["--role-only"] },
  { file: "schema.sql", flags: [] },
  { file: DATA_FILE, flags: ["--data-only", "--use-copy"] },
];
const UNFINISHED = ".partial";

function run({ spawn }, command, words, options) {
  const result = spawn(command, words, { cwd: REPOSITORY_ROOT, stdio: "inherit", ...options });
  if (result.status !== 0) throw new Error(`this command failed: ${command} ${words.join(" ")}`);
}

function supabase(io, ...words) {
  run(io, "npx", ["--no", "supabase", ...words]);
}

function remoteFlag() {
  const ref = findLinkedRef({ env: process.env, readLinkedRefFile });
  if (!ref) throw new Error("no hosted project is linked: run `npx supabase link --project-ref <ref>`");
  return `--remote=${ref}`;
}

/** Opens the encrypted disk (macOS asks for its password), runs `work(folder)` and closes the disk again. */
function withDisk(io, work) {
  // A new folder and not `/Volumes/…`, where a plain folder of the same name could take the data unencrypted.
  const disk = mkdtempSync(join(tmpdir(), "poetry-hub-backups-"));
  run(io, "hdiutil", ["attach", BACKUP_IMAGE, "-mountpoint", disk, "-nobrowse"]);
  try {
    return work(disk);
  } finally {
    // Forced, because Spotlight can still be reading the new files.
    const closed = io.spawn("hdiutil", ["detach", disk, "-force"], { stdio: "ignore" });
    if (closed.status !== 0) io.report(`the backup disk is still open, close it: hdiutil detach "${disk}"`);
  }
}

function readDump(folder) {
  const path = join(folder, DATA_FILE);
  return readFileSync(path, "utf8");
}

function isSaved(folder, { bucket, path, size }) {
  const file = join(folder, bucket, path);
  const stats = statSync(file, { throwIfNoEntry: false });
  return stats?.size === size;
}

function saveBackup(io, disk, remote) {
  // Swedish writes a date as `2026-12-28 14:12:33`, so the names sort by age.
  const startedAt = new Date().toLocaleString("sv-SE");
  const name = startedAt.replace(" ", "_").replaceAll(":", "");
  const folder = join(disk, name + UNFINISHED);
  mkdirSync(folder);
  // One after another: each dump signs in with a temporary login that the next one replaces.
  for (const { file, flags } of DUMPS) supabase(io, "db", "dump", ...flags, "--file", join(folder, file), remote);

  const dump = readDump(folder);
  const pictures = listPictures(dump);
  for (const bucket of BUCKETS) {
    if (!pictures.some((picture) => picture.bucket === bucket)) continue;
    supabase(io, "storage", "cp", "-r", `ss:///${bucket}`, join(folder, bucket), remote, "--experimental");
  }
  const missing = pictures.filter((picture) => !isSaved(folder, picture));
  if (missing.length > 0) {
    const paths = missing.map((picture) => picture.path);
    throw new Error(`the backup is not complete, these pictures were not copied: ${paths.join(", ")}`);
  }
  renameSync(folder, join(disk, name));
  io.report(`backup ${name} is complete, pictures: ${pictures.length}`);
  return name;
}

function restoreBackup(io, disk, name) {
  const folder = join(disk, name);
  if (name.endsWith(UNFINISHED) || !existsSync(join(folder, DATA_FILE))) {
    throw new Error(`there is no complete backup named ${name}: see npm run db:list`);
  }
  const dump = readDump(folder);
  const pictures = listPictures(dump);
  const sql = buildLoadSql(dump);

  supabase(io, "db", "reset", "--no-seed");
  const psql = ["psql", "--username=postgres", "--dbname=postgres", "--quiet", "--set=ON_ERROR_STOP=1"];
  run(io, "docker", ["exec", "-i", DATABASE_CONTAINER, ...psql], { input: sql, stdio: ["pipe", "inherit", "inherit"] });
  for (const { bucket, path, type, cacheControl } of pictures) {
    const recorded = ["--content-type", type, "--cache-control", cacheControl];
    supabase(io, "storage", "cp", join(folder, bucket, path), `ss:///${bucket}/${path}`, ...recorded, "--experimental", "--yes");
  }
  io.report(`backup ${name} is in the local database; to bring the test data back: npx supabase db reset`);
}

export function backup(io) {
  const remote = remoteFlag();
  withDisk(io, (disk) => saveBackup(io, disk, remote));
}

export function list(io) {
  withDisk(io, (disk) => {
    const entries = readdirSync(disk);
    const names = entries.filter((name) => !name.startsWith("."));
    const newestFirst = names.sort().reverse();
    for (const name of newestFirst) io.report(name);
  });
}

export function restore(io, name) {
  if (!name) throw new Error("name a backup: npm run db:restore <name>; the names: npm run db:list");
  withDisk(io, (disk) => restoreBackup(io, disk, name));
}

export function pull(io) {
  const remote = remoteFlag();
  // Before the backup, which takes minutes and would be made for nothing.
  supabase(io, "status");
  io.report("this replaces all data of the local database; Ctrl+C stops it");
  withDisk(io, (disk) => {
    const name = saveBackup(io, disk, remote);
    restoreBackup(io, disk, name);
  });
}

/** Runs one command against the real programs; a failure is one line and a non-zero exit code. */
export function runCommand(command, ...words) {
  const io = { spawn: spawnSync, report: (line) => console.log(line) };
  try {
    command(io, ...words);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

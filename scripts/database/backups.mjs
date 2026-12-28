// What the `db:*` commands do. Run by hand on the owner's Mac, never in CI.
// The Supabase CLI reads the hosted project when it gets `--remote`; without it, it acts on the local stack.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

import { REPOSITORY_ROOT, findLinkedRef, readLinkedRefFile } from "../hosted-config/local-project.mjs";
import { buildLocalSql, buildSiteSql, listPictures } from "./dump.mjs";

const BACKUP_IMAGE = join(homedir(), "Documents", "PoetryHubBackups.sparsebundle");
const DATABASE_CONTAINER = "supabase_db_Poetry-Hub";
const LOCAL_CONNECTION = "user=postgres dbname=postgres";
// Written by `supabase link`: the address of the hosted database, without its password.
const POOLER_URL_FILE = join(REPOSITORY_ROOT, "supabase", ".temp", "pooler-url");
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

function findRef() {
  const ref = findLinkedRef({ env: process.env, readLinkedRefFile });
  if (!ref) throw new Error("no hosted project is linked: run `npx supabase link --project-ref <ref>`");
  return ref;
}

/** Runs SQL through the psql of the local stack, because the Mac has none. */
function psql(io, sql, { connection = LOCAL_CONNECTION, password } = {}) {
  const words = ["psql", `--dbname=${connection}`, "--quiet", "--set=ON_ERROR_STOP=1"];
  // The password goes through the environment, because every program can read the arguments of the others.
  const env = { ...process.env, PGPASSWORD: password };
  const options = { input: sql, stdio: ["pipe", "ignore", "inherit"], env };
  run(io, "docker", ["exec", "-i", "-e", "PGPASSWORD", DATABASE_CONTAINER, ...words], options);
}

/** One line typed in the terminal; a hidden one is not shown. */
function ask({ spawn }, question, { isHidden = false } = {}) {
  const flags = isHidden ? "-rs" : "-r";
  const script = `IFS= read ${flags} -p "$1" answer && printf %s "$answer"`;
  const options = { stdio: ["inherit", "pipe", "inherit"], encoding: "utf8" };
  return spawn("bash", ["-c", script, "bash", question], options).stdout;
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

function openBackup(disk, name) {
  const folder = join(disk, name);
  if (name.endsWith(UNFINISHED) || !existsSync(join(folder, DATA_FILE))) {
    throw new Error(`there is no complete backup named ${name}: see npm run db:list`);
  }
  const dump = readDump(folder);
  return { folder, dump, pictures: listPictures(dump) };
}

function uploadPictures(io, folder, pictures, ...target) {
  for (const { bucket, path, type, cacheControl } of pictures) {
    const recorded = ["--content-type", type, "--cache-control", cacheControl];
    const flags = [...recorded, ...target, "--experimental", "--yes"];
    supabase(io, "storage", "cp", join(folder, bucket, path), `ss:///${bucket}/${path}`, ...flags);
  }
}

function restoreBackup(io, disk, name) {
  const { folder, dump, pictures } = openBackup(disk, name);
  const sql = buildLocalSql(dump);
  supabase(io, "db", "reset", "--no-seed");
  psql(io, sql);
  uploadPictures(io, folder, pictures);
  io.report(`backup ${name} is in the local database; to bring the test data back: npx supabase db reset`);
}

function findSiteConnection({ readPoolerUrl }, ref) {
  const address = readPoolerUrl().trim();
  const { hostname, port, username } = new URL(address);
  if (!username.endsWith(`.${ref}`)) throw new Error("the saved database address is of another project: link again");
  return `host=${hostname} port=${port} user=${username} dbname=postgres sslmode=require`;
}

function restoreSiteBackup(io, disk, name, { remote, database }) {
  const { folder, dump, pictures } = openBackup(disk, name);
  const sql = buildSiteSql(dump);
  const safetyCopy = saveBackup(io, disk, remote);
  psql(io, sql, database);
  io.report(`the site has the data of ${name}; to undo: npm run db:restore-site ${safetyCopy}`);

  const { pictures: present } = openBackup(disk, safetyCopy);
  const presentPaths = present.map((picture) => picture.path);
  const missing = pictures.filter((picture) => !presentPaths.includes(picture.path));
  uploadPictures(io, folder, missing, remote);
  io.report(`pictures brought back: ${missing.length}. Now redeploy in Vercel, or the site shows old pages for a while`);
}

function requireName(command, name) {
  if (!name) throw new Error(`name a backup: npm run ${command} <name>; the names: npm run db:list`);
}

export function backup(io) {
  const remote = `--remote=${findRef()}`;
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
  requireName("db:restore", name);
  withDisk(io, (disk) => restoreBackup(io, disk, name));
}

/** The only command that changes the real site. */
export function restoreSite(io, name) {
  requireName("db:restore-site", name);
  const ref = findRef();
  const connection = findSiteConnection(io, ref);
  // Its psql is used.
  supabase(io, "status");

  io.report(`this replaces ALL data of the REAL site with ${name}; everything written since then is lost`);
  const typedRef = ask(io, `to go on, type the project's ref (${ref}): `);
  if (typedRef !== ref) throw new Error("that is not the ref: nothing was changed");
  const password = ask(io, "database password (not shown): ", { isHidden: true });
  const database = { connection, password };
  // A wrong password shows now, and not after the backup.
  psql(io, "select 1;", database);
  withDisk(io, (disk) => restoreSiteBackup(io, disk, name, { remote: `--remote=${ref}`, database }));
}

export function pull(io) {
  const remote = `--remote=${findRef()}`;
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
  const readPoolerUrl = () => readFileSync(POOLER_URL_FILE, "utf8");
  const io = { spawn: spawnSync, report: (line) => console.log(line), readPoolerUrl };
  try {
    command(io, ...words);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

// An invented hosted project and a stand-in for the programs the backup commands start. The files are real ones in a
// temporary folder; nothing here touches Docker, a disk image, the network or a project.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { vi } from "vitest";

export const REF = "abcdefghijklmnopqrst";
export const EMAIL = "reader@real-mail.test";
export const NOW = new Date(2026, 11, 28, 14, 12, 33);
export const BACKUP_NAME = "2026-12-28_141233";
export const MIGRATIONS = ["20261015160958", "20261028160000"];

export const PHOTO = { bucket: "author-photos", path: "author-1/photo.jpg", content: "photo" };
export const ILLUSTRATION = { bucket: "poem-illustrations", path: "author-1/poem.png", content: "illustration" };
export const LEFTOVER = { bucket: "poem-illustrations", path: "author-1/leftover.png", content: "left over" };
export const FILES = [PHOTO, ILLUSTRATION, LEFTOVER];

function copyBlock(table, columns, rows) {
  const [schema, name] = table.split(".");
  const columnList = columns.map((column) => `"${column}"`).join(", ");
  const lines = rows.map((row) => row.join("\t"));
  return [`COPY "${schema}"."${name}" (${columnList}) FROM stdin;`, ...lines, "\\.", ""].join("\n");
}

function fileRow({ bucket, path, content }) {
  const metadata = { size: content.length, mimetype: "image/png", cacheControl: "max-age=3600" };
  return [bucket, path, JSON.stringify(metadata)];
}

/** Two poems, one author with a photo, one draft profile without names, and an illustration that no poem names. */
export function dataDump({ files = FILES, photoPath = PHOTO.path } = {}) {
  const users = copyBlock("auth.users", ["id", "email"], [["user-1", EMAIL]]);
  const profiles = copyBlock(
    "public.author_profiles",
    ["id", "first_name", "last_name", "photo_path"],
    [
      ["author-1", "Ann", "Lee", photoPath],
      ["author-2", "\\N", "\\N", "\\N"],
    ],
  );
  const poems = copyBlock(
    "public.poems",
    ["id", "text", "illustration_path"],
    [
      ["poem-1", "first line\\nsecond\\tline", ILLUSTRATION.path],
      ["poem-2", "\\\\.", "\\N"],
    ],
  );
  const cases = copyBlock("public.violation_cases", ["id"], []);
  const objects = copyBlock("storage.objects", ["bucket_id", "name", "metadata"], files.map(fileRow));
  return ["SET row_security = off;", users, profiles, poems, cases, objects, "RESET ALL;", ""].join("\n");
}

function valueAfter(words, flag) {
  const index = words.indexOf(flag);
  return index === -1 ? undefined : words[index + 1];
}

function saveFile(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

const DONE = { status: 0, stdout: "" };
const FAILED = { status: 1, stdout: "", stderr: `password=secret for ${EMAIL}` };

/**
 * The outside world of one test. `state` can be changed before or during a run: `brokenDumps` and `emptyDumps` name dump
 * files, `brokenPaths` pictures that never copy, `stopsCopy` a picture that stops the copy of its whole bucket, and
 * `openedPath` the path by which macOS knows the open disk.
 */
export function createMac(overrides = {}) {
  const root = mkdtempSync(join(tmpdir(), "database-backup-"));
  const state = {
    root,
    image: join(root, "Backups.sparsebundle"),
    mountPoint: join(root, "volume"),
    isOpen: false,
    encrypted: true,
    infoFails: false,
    openedPath: undefined,
    migrationList: undefined,
    docker: true,
    password: true,
    closes: true,
    dump: dataDump(),
    hostedFiles: FILES,
    migrationsFail: false,
    brokenDumps: [],
    emptyDumps: [],
    brokenPaths: [],
    stopsCopy: undefined,
    ...overrides,
  };

  if (state.isOpen) {
    mkdirSync(state.image);
    mkdirSync(state.mountPoint);
  }

  function hdiutil([action]) {
    if (action === "info") return state.infoFails && state.isOpen ? FAILED : DONE;
    if (action === "detach") {
      if (state.closes) state.isOpen = false;
      return state.closes ? DONE : FAILED;
    }
    if (!state.password) return FAILED;
    mkdirSync(state.image, { recursive: true });
    mkdirSync(state.mountPoint, { recursive: true });
    state.isOpen = true;
    return DONE;
  }

  function plutil() {
    const other = { "image-path": join(root, "Other.dmg"), "system-entities": [{ "mount-point": "/Volumes/Other" }] };
    const entities = [{}, { "mount-point": state.mountPoint }];
    const imagePath = state.openedPath ?? state.image;
    const ours = { "image-path": imagePath, "image-encrypted": state.encrypted, "system-entities": entities };
    const images = state.isOpen ? [other, ours] : [other];
    return { status: 0, stdout: JSON.stringify({ images }) };
  }

  function dumpDatabase(words) {
    const file = valueAfter(words, "--file");
    const name = basename(file);
    if (state.brokenDumps.includes(name)) return FAILED;
    const content = name === "data.sql" ? state.dump : "create role reader;";
    saveFile(file, state.emptyDumps.includes(name) ? "" : content);
    return DONE;
  }

  function copyBucket(source, destination) {
    const bucket = source.replace("ss:///", "");
    for (const file of state.hostedFiles.filter((hosted) => hosted.bucket === bucket)) {
      if (file.path === state.stopsCopy) return FAILED;
      if (!state.brokenPaths.includes(file.path)) saveFile(join(destination, file.path), file.content);
    }
    return DONE;
  }

  function copyFile(source, destination) {
    const file = state.hostedFiles.find((hosted) => source === `ss:///${hosted.bucket}/${hosted.path}`);
    if (file === undefined || state.brokenPaths.includes(file.path)) return FAILED;
    saveFile(destination, file.content);
    return DONE;
  }

  function supabase(words) {
    const [group, action] = words;
    if (group === "migration") {
      const migrations = MIGRATIONS.map((version) => ({ local: version, remote: version }));
      const stdout = state.migrationList ?? JSON.stringify({ migrations });
      return state.migrationsFail ? FAILED : { status: 0, stdout };
    }
    if (group === "db" && action === "dump") return dumpDatabase(words);
    if (group === "storage" && action === "cp") {
      return words[2] === "-r" ? copyBucket(words[3], words[4]) : copyFile(words[2], words[3]);
    }
    throw new Error(`unexpected CLI call: ${words.join(" ")}`);
  }

  const spawn = vi.fn((command, words) => {
    if (command === "docker") return state.docker ? DONE : FAILED;
    if (command === "hdiutil") return hdiutil(words);
    if (command === "plutil") return plutil();
    if (command === "npx") return supabase(words.slice(2));
    throw new Error(`unexpected program: ${command}`);
  });

  const reported = [];
  const io = { spawn, env: {}, now: () => NOW, report: (line) => reported.push(line) };
  /** The started programs, each as one line. */
  const started = () => spawn.mock.calls.map(([command, words]) => [command, ...words].join(" "));
  return { state, io, reported, started };
}

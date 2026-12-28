// What one backup folder holds, and which folders on the disk are backups.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const DATA_FILE = "data.sql";
export const DUMPS = [
  { step: "roles", file: "roles.sql", flags: ["--role-only"] },
  { step: "structure", file: "schema.sql", flags: [] },
  { step: "data", file: DATA_FILE, flags: ["--data-only", "--use-copy"] },
];
/** A folder has this ending until its backup is complete. */
export const UNFINISHED_ENDING = ".partial";

const MANIFEST_FILE = "manifest.json";
const MANIFEST_VERSION = 1;
const TWO_DIGITS = 2;

function pad(number) {
  return String(number).padStart(TWO_DIGITS, "0");
}

/** `2026-12-28_141233` in the owner's local time: the name the owner types, so it matches their clock. */
export function folderName(date) {
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join("");
  return `${day}_${time}`;
}

export function writeManifest(folder, content) {
  const manifest = { version: MANIFEST_VERSION, ...content };
  const text = JSON.stringify(manifest, null, 2);
  const path = join(folder, MANIFEST_FILE);
  writeFileSync(path, `${text}\n`);
}

/** The manifest, or undefined when the folder has none that this version can read. */
function readManifest(folder) {
  const path = join(folder, MANIFEST_FILE);
  try {
    const text = readFileSync(path, "utf8");
    const manifest = JSON.parse(text);
    return manifest.version === MANIFEST_VERSION ? manifest : undefined;
  } catch {
    return undefined;
  }
}

function readBackup(mountPoint, name) {
  if (name.endsWith(UNFINISHED_ENDING)) return { name, state: "unfinished" };
  const folder = join(mountPoint, name);
  const manifest = readManifest(folder);
  if (manifest === undefined) return { name, state: "no-manifest" };
  return { name, state: "complete", manifest };
}

/** Every backup folder of the open disk, newest first: the names start with the date and time. */
export function listBackups(mountPoint) {
  const entries = readdirSync(mountPoint, { withFileTypes: true });
  // macOS keeps folders of its own on every disk (`.fseventsd`, `.Spotlight-V100`).
  const folders = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith("."));
  const names = folders.map((folder) => folder.name);
  const newestFirst = names.sort().reverse();
  return newestFirst.map((name) => readBackup(mountPoint, name));
}

export function describeNumbers({ poems, authors, pictures }) {
  return `poems ${poems}, authors ${authors}, pictures ${pictures}`;
}

export function describeBackup({ name, state, manifest }) {
  if (state === "unfinished") return `${name}: not finished, cannot be restored`;
  if (state === "no-manifest") {
    return `${name}: no manifest, restored by hand only (docs/pre-deploy-checklist.md, section 8)`;
  }
  const created = new Date(manifest.createdAt).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" });
  const numbers = describeNumbers(manifest.numbers);
  const lost = manifest.lostPictures.length;
  const lostNote = lost === 0 ? "" : `, ${lost} lost before the backup`;
  return `${name}: made ${created}, project ${manifest.projectRef}, ${numbers}${lostNote}`;
}

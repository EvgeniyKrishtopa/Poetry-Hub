// Is a backup whole? The same checks run when it is made and again before it is restored.
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { DATA_FILE, DUMPS } from "./backup-folder.mjs";
import { REQUIRED_TABLES, countRows, listPictures, parseDump } from "./dump-file.mjs";
import { fail } from "./result.mjs";

const PARENT_FOLDER = "..";

function fileSize(path) {
  const stats = statSync(path, { throwIfNoEntry: false });
  return stats?.size;
}

/** One name for a picture across both buckets, as the manifest writes it. */
export function pictureKey({ bucket, path }) {
  return `${bucket}/${path}`;
}

/** Where a picture lies in the backup; undefined for a name that would lead out of the folder. */
export function pictureFile(folder, picture) {
  const segments = picture.path.split("/");
  if (segments.includes(PARENT_FOLDER)) return undefined;
  return join(folder, picture.bucket, picture.path);
}

function isSaved(folder, picture) {
  const file = pictureFile(folder, picture);
  if (file === undefined || picture.size === undefined) return false;
  return fileSize(file) === picture.size;
}

export function findMissingPictures(folder, pictures) {
  return pictures.filter((picture) => !isSaved(folder, picture));
}

/** One dump right after it was written: a failed or interrupted dump can leave an empty file. */
export function hasContent(folder, file) {
  const path = join(folder, file);
  const size = fileSize(path);
  return size !== undefined && size > 0;
}

/** The tables of the data dump, once all three dumps are known to be there and whole. */
export function readDumps(folder) {
  const empty = DUMPS.filter(({ file }) => !hasContent(folder, file));
  if (empty.length > 0) {
    const lines = empty.map(({ step, file }) => `${step}: ${file} is missing or empty`);
    return fail(...lines);
  }
  const dataPath = join(folder, DATA_FILE);
  const text = readFileSync(dataPath, "utf8");
  const dump = parseDump(text);
  if (!dump.ok) return fail(`data: ${DATA_FILE} is cut short or damaged`);
  const absent = REQUIRED_TABLES.filter((name) => !dump.tables.has(name));
  if (absent.length > 0) return fail(`data: ${DATA_FILE} has no ${absent.join(", ")}`);
  return dump;
}

function compareRows(expected, found) {
  const names = Object.keys(expected);
  const changed = names.filter((name) => expected[name] !== found[name]);
  return changed.map((name) => `data: ${name} should have ${expected[name]} rows, found ${found[name] ?? "no table"}`);
}

/** The checks of a new backup again, and the manifest's own counts: a file can be damaged after it was checked. */
export function checkChosenBackup(folder, manifest) {
  const dump = readDumps(folder);
  if (!dump.ok) return dump;
  const found = countRows(dump.tables);
  const rowLines = compareRows(manifest.rows, found);

  const pictures = listPictures(dump.tables);
  const missing = findMissingPictures(folder, pictures);
  const knownAsLost = new Set(manifest.lostPictures);
  const unexpected = missing.filter((picture) => !knownAsLost.has(pictureKey(picture)));
  const pictureLines = unexpected.map((picture) => `${picture.bucket}: ${picture.path} is missing or damaged`);

  const lines = [...rowLines, ...pictureLines];
  if (lines.length > 0) return fail(...lines);
  return dump;
}

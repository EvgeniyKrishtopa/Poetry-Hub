// One backup: three dumps, the pictures of both buckets, the checks, the manifest.
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

import { withDisk } from "./backup-disk.mjs";
import { DUMPS, UNFINISHED_ENDING, describeNumbers, folderName, writeManifest } from "./backup-folder.mjs";
import { findMissingPictures, hasContent, pictureFile, readDumps } from "./check-backup.mjs";
import { BUCKETS, countNumbers, countRows, listPictures } from "./dump-file.mjs";
import { checkDocker, findHostedTarget, readAppliedMigrations } from "./project.mjs";
import { done, fail } from "./result.mjs";
import { commandByHand, runSupabase } from "./supabase-cli.mjs";

const DUMP_TIMEOUT_MS = 600_000;
// Where the owner's own run of a failed dump writes, so readers' data does not land on the screen or in a file.
const NOWHERE = "/dev/null";

// One after another: each dump signs in with a temporary login that the next one replaces, so two at once fail.
function saveDumps(io, source, folder) {
  for (const { step, file, flags } of DUMPS) {
    io.report(`copying the ${step}`);
    const command = ["db", "dump", ...flags, "--file"];
    const path = join(folder, file);
    const dump = runSupabase(io, source, [...command, path], { timeoutMs: DUMP_TIMEOUT_MS });
    if (!dump.ok || !hasContent(folder, file)) {
      const byHand = commandByHand(source, [...command, NOWHERE]);
      return fail(`${step}: the dump failed; to see why, run: ${byHand}`);
    }
  }
  return { ok: true };
}

function copyBucket(io, source, folder, bucket) {
  const bucketFolder = join(folder, bucket);
  const command = ["storage", "cp", "-r", `ss:///${bucket}`, bucketFolder, "--experimental"];
  runSupabase(io, source, command);
}

function copyPicture(io, source, folder, picture) {
  const file = pictureFile(folder, picture);
  const parent = dirname(file);
  rmSync(file, { force: true });
  mkdirSync(parent, { recursive: true });
  const command = ["storage", "cp", `ss:///${picture.bucket}/${picture.path}`, file, "--experimental"];
  runSupabase(io, source, command);
}

// The CLI's exit code is not looked at: what counts is whether every file is there in its recorded size.
function savePictures(io, source, folder, pictures) {
  for (const bucket of BUCKETS) {
    const inBucket = pictures.filter((picture) => picture.bucket === bucket);
    if (inBucket.length === 0) continue;
    io.report(`copying ${inBucket.length} files of ${bucket}`);
    copyBucket(io, source, folder, bucket);
  }
  // One bad file can stop the copy of a whole bucket, so what is missing is tried once more by itself.
  const missing = findMissingPictures(folder, pictures);
  for (const picture of missing) copyPicture(io, source, folder, picture);
  // All of them again: a second try can overwrite a file whose name differs only in capital letters.
  return findMissingPictures(folder, pictures);
}

// The CLI builds its own paths from these names when it copies a whole bucket, so they are checked before the first copy.
function checkPictureNames(folder, pictures) {
  const misnamed = pictures.filter((picture) => pictureFile(folder, picture) === undefined);
  if (misnamed.length === 0) return { ok: true };
  const lines = misnamed.map((picture) => `${picture.bucket}: the name ${picture.path} leads out of the backup`);
  return fail(...lines);
}

function describeMissingPictures(source, missing) {
  const lines = missing.map((picture) => `${picture.bucket}: ${picture.path} could not be copied`);
  const buckets = new Set(missing.map((picture) => picture.bucket));
  const hints = [...buckets].map((bucket) => {
    const byHand = commandByHand(source, ["storage", "ls", "-r", `ss:///${bucket}`, "--experimental"]);
    return `to see the files of ${bucket}, run: ${byHand}`;
  });
  return [...lines, ...hints];
}

function fillFolder(io, source, folder) {
  const saved = saveDumps(io, source, folder);
  if (!saved.ok) return saved;
  const dump = readDumps(folder);
  if (!dump.ok) return dump;

  const pictures = listPictures(dump.tables);
  const names = checkPictureNames(folder, pictures);
  if (!names.ok) return names;
  const missing = savePictures(io, source, folder, pictures);
  if (missing.length > 0) {
    const lines = describeMissingPictures(source, missing);
    return fail(...lines);
  }
  return dump;
}

/**
 * Makes one backup of `source` on the open disk. The folder gets its final name last, so a run that stops anywhere leaves a
 * folder that no restore accepts.
 */
export function makeBackup(io, { source, projectRef, migrations, mountPoint }) {
  const startedAt = io.now();
  const name = folderName(startedAt);
  const finalFolder = join(mountPoint, name);
  const folder = `${finalFolder}${UNFINISHED_ENDING}`;
  mkdirSync(folder);

  const dump = fillFolder(io, source, folder);
  if (!dump.ok) return fail(...dump.lines, `the unfinished folder is ${name}${UNFINISHED_ENDING}`);

  const numbers = countNumbers(dump.tables);
  const rows = countRows(dump.tables);
  const createdAt = startedAt.toISOString();
  writeManifest(folder, { createdAt, projectRef, migrations, numbers, rows, lostPictures: [] });
  renameSync(folder, finalFolder);
  return { ok: true, name, numbers };
}

/** `npm run db:backup`. */
export async function runBackup(io, { image, readLinkedRefFile }) {
  const project = findHostedTarget({ env: io.env, readLinkedRefFile });
  if (!project.ok) return project;
  const docker = checkDocker(io);
  if (!docker.ok) return docker;
  const applied = readAppliedMigrations(io, project.target);
  if (!applied.ok) return applied;

  return withDisk(io, image, (mountPoint) => {
    const { target } = project;
    const backup = makeBackup(io, { source: target, projectRef: target.ref, migrations: applied.versions, mountPoint });
    if (!backup.ok) return backup;
    const numbers = describeNumbers(backup.numbers);
    return done(`backup ${backup.name} is complete: ${numbers}`);
  });
}

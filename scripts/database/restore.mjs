// `npm run db:restore`: puts the rows and pictures of one backup into the local stack.
import { join } from "node:path";

import { diskExists, withDisk } from "./backup-disk.mjs";
import { describeBackup, describeNumbers, listBackups } from "./backup-folder.mjs";
import { checkChosenBackup } from "./check-backup.mjs";
import { NO_BACKUP } from "./list-backups.mjs";
import { buildLoadScript } from "./load-script.mjs";
import { uploadPictures } from "./pictures.mjs";
import { checkDocker, checkLocalStack, checkRepoMigrations } from "./project.mjs";
import { done, fail } from "./result.mjs";
import { runLoadScript } from "./run-psql.mjs";
import { LOCAL_TARGET, applyLaterMigrations, commandByHand, resetLocalDatabase } from "./supabase-cli.mjs";

const USAGE = "usage: npm run db:restore <name of a backup>";
const NOTHING_CHANGED = "nothing was changed";
const CACHED_PAGES =
  "a running local site shows old pages from its cache: start it again, and build it first if it runs from a build";
const TEST_DATA_BACK = `to bring the test data back, run: ${commandByHand(LOCAL_TARGET, ["db", "reset"])}`;

function describeChoices(backups) {
  const complete = backups.filter((backup) => backup.state === "complete");
  if (complete.length === 0) return ["the disk has no backup that can be restored"];
  const descriptions = complete.map(describeBackup);
  return ["the backups that can be restored:", ...descriptions];
}

async function refuseWithChoices(io, image, lines) {
  // Asked first, because opening a disk that does not exist creates it.
  if (!diskExists(image)) return fail(...lines, NO_BACKUP);
  const listed = await withDisk(io, image, (mountPoint) => {
    const backups = listBackups(mountPoint);
    const choices = describeChoices(backups);
    return done(...choices);
  });
  return fail(...lines, ...listed.lines);
}

function chooseBackup(mountPoint, name) {
  const backups = listBackups(mountPoint);
  const chosen = backups.find((backup) => backup.name === name);
  if (chosen?.state === "complete") return { ok: true, manifest: chosen.manifest };
  const reason = chosen === undefined ? `there is no backup named ${name}` : describeBackup(chosen);
  const choices = describeChoices(backups);
  return fail(reason, NOTHING_CHANGED, USAGE, ...choices);
}

/** What has to hold before the local database is erased: a whole backup whose structure this checkout can build. */
function prepareLocalRestore(folder, manifest, readRepoVersions) {
  const dump = checkChosenBackup(folder, manifest);
  if (!dump.ok) return dump;
  const checkout = checkRepoMigrations(manifest.migrations, readRepoVersions);
  if (!checkout.ok) return checkout;
  const script = buildLoadScript(dump.tables);
  return { ok: true, tables: dump.tables, script };
}

// The whole command, because `db:pull` restores too, and its owner has typed no restore to repeat.
function restoreAgain(name) {
  return `run the restore again: npm run db:restore ${name}`;
}

function describeFailedLoad(load, name) {
  const outcome = load.isUnknown ? restoreAgain(name) : "the local database is empty now";
  return fail(...load.lines, outcome, TEST_DATA_BACK);
}

/** Replaces the local database and pictures with one backup of the open disk. */
export function restoreLocally(io, { mountPoint, name, manifest, readRepoVersions }) {
  const folder = join(mountPoint, name);
  const prepared = prepareLocalRestore(folder, manifest, readRepoVersions);
  if (!prepared.ok) return fail(...prepared.lines, NOTHING_CHANGED);

  io.report("erasing the local database and building its structure");
  const lastVersion = manifest.migrations.toSorted().at(-1);
  const reset = resetLocalDatabase(io, lastVersion);
  if (!reset.ok) {
    const reason = `the local database could not be built again; to see why, run: ${reset.byHand}`;
    const advice = restoreAgain(name);
    return fail(reason, `once that is solved, ${advice}`, TEST_DATA_BACK);
  }

  io.report("loading the rows");
  const load = runLoadScript(io, prepared.script);
  if (!load.ok) return describeFailedLoad(load, name);

  io.report("applying later migrations");
  const migrated = applyLaterMigrations(io);
  if (!migrated.ok) {
    const reason = `later migrations: one failed; to see why, run: ${migrated.byHand}`;
    return fail(reason, "the rows are loaded on the older structure, and no picture was uploaded", TEST_DATA_BACK);
  }

  const pictures = uploadPictures(io, { folder, tables: prepared.tables });
  if (!pictures.ok) {
    const advice = restoreAgain(name);
    return fail(...pictures.lines, `the rows are restored; for the pictures ${advice}`, CACHED_PAGES, TEST_DATA_BACK);
  }
  const numbers = describeNumbers(manifest.numbers);
  return done(`backup ${name} is restored locally: ${numbers}`, ...pictures.lines, CACHED_PAGES, TEST_DATA_BACK);
}

/** `npm run db:restore`. */
export async function runRestore(io, { image, argv, readRepoVersions }) {
  if (argv.length !== 1) return refuseWithChoices(io, image, ["name one backup", USAGE]);
  const [backupName] = argv;

  const docker = checkDocker(io);
  if (!docker.ok) return docker;
  const stack = checkLocalStack(io);
  if (!stack.ok) return stack;
  if (!diskExists(image)) return fail(NO_BACKUP);

  return withDisk(io, image, (mountPoint) => {
    const chosen = chooseBackup(mountPoint, backupName);
    if (!chosen.ok) return chosen;
    return restoreLocally(io, { mountPoint, name: backupName, manifest: chosen.manifest, readRepoVersions });
  });
}

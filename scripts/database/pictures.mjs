// Makes the two buckets of a target hold the pictures that its restored rows name.
import { findMissingPictures, pictureFile, pictureKey } from "./check-backup.mjs";
import { BUCKETS, listPictures } from "./dump-file.mjs";
import { done, fail } from "./result.mjs";
import { readJson } from "./run-psql.mjs";
import { runSupabase } from "./supabase-cli.mjs";

const [PHOTOS_BUCKET, ILLUSTRATIONS_BUCKET] = BUCKETS;
const TARGET_PICTURES_QUERY = `
with files as (
  select bucket_id as bucket, name as path, created_at as "createdAt"
  from storage.objects
  where bucket_id in ('${PHOTOS_BUCKET}', '${ILLUSTRATIONS_BUCKET}')
), named as (
  select '${PHOTOS_BUCKET}' as bucket, photo_path as path from public.author_profiles where photo_path is not null
  union
  select '${ILLUSTRATIONS_BUCKET}', illustration_path from public.poems where illustration_path is not null
)
select json_build_object(
  'files', (select coalesce(json_agg(files), '[]') from files),
  'named', (select coalesce(json_agg(named), '[]') from named)
);`;
// Without a terminal the CLI skips a removal that nobody confirmed and still exits with 0.
const FLAGS = ["--experimental", "--yes"];

function storageAddress(picture) {
  return `ss:///${pictureKey(picture)}`;
}

function removePicture(io, target, picture) {
  const address = storageAddress(picture);
  const removal = runSupabase(io, target, ["storage", "rm", address, ...FLAGS]);
  return removal.ok;
}

// One by one with its own address: a recursive copy into an existing bucket adds the local folder's name to every path.
function uploadPicture(io, target, folder, picture) {
  const file = pictureFile(folder, picture);
  const address = storageAddress(picture);
  const recorded = ["--content-type", picture.type, "--cache-control", picture.cacheControl];
  const upload = runSupabase(io, target, ["storage", "cp", file, address, ...recorded, ...FLAGS]);
  return upload.ok;
}

function readSavedPictures(folder, tables) {
  const pictures = listPictures(tables);
  const missing = findMissingPictures(folder, pictures);
  const saved = pictures.filter((picture) => !missing.includes(picture));
  return new Map(saved.map((picture) => [pictureKey(picture), picture]));
}

/** What has to be done, from the target's own state and the two backups. */
function planPictures({ files, named }, { saved, lostPictures, beganAt }) {
  const namedKeys = new Set(named.map(pictureKey));
  const listedKeys = new Set(files.map(pictureKey));
  const lostKeys = new Set(lostPictures);
  const isLost = (picture) => lostKeys.has(pictureKey(picture));

  // A file newer than the restored rows was uploaded by a reader in the meantime.
  const beganTime = new Date(beganAt);
  const unnamed = files.filter((file) => !namedKeys.has(pictureKey(file)) && new Date(file.createdAt) < beganTime);
  const absent = named.filter((picture) => !listedKeys.has(pictureKey(picture)) || isLost(picture));
  const uploads = absent.filter((picture) => saved.has(pictureKey(picture)));
  // Listed, but the file behind the listing is gone, and Storage refuses an upload to a listed path.
  const emptyListings = uploads.filter((picture) => listedKeys.has(pictureKey(picture)));
  return {
    removals: [...unnamed.filter((file) => !isLost(file)), ...emptyListings],
    uploads: uploads.map((picture) => saved.get(pictureKey(picture))),
    onlyCopies: unnamed.filter(isLost),
    nowhere: absent.filter((picture) => !saved.has(pictureKey(picture))),
  };
}

/**
 * Runs after the rows are committed at `target`. `folder` and `tables` are the chosen backup, `beganAt` the time the rows
 * were replaced, `lostPictures` what a fresh backup of the target could not copy. Tries every file before it answers.
 */
export function restorePictures(io, target, { folder, tables, beganAt, lostPictures }) {
  const state = readJson(io, target, TARGET_PICTURES_QUERY);
  if (!state.ok) return fail("the list of pictures could not be read, so no picture was changed");
  const saved = readSavedPictures(folder, tables);
  const plan = planPictures(state.value, { saved, lostPictures, beganAt });

  io.report(`pictures: ${plan.removals.length} to remove, ${plan.uploads.length} to upload`);
  // Removals first: the upload cap counts an author's files, and it binds this command too.
  const notRemoved = plan.removals.filter((picture) => !removePicture(io, target, picture));
  const notUploaded = plan.uploads.filter((picture) => !uploadPicture(io, target, folder, picture));

  const failures = [
    ...notRemoved.map(({ bucket, path }) => `${bucket}: ${path} could not be removed`),
    ...notUploaded.map(({ bucket, path }) => `${bucket}: ${path} could not be uploaded`),
  ];
  const notes = [
    ...plan.onlyCopies.map(({ bucket, path }) => `${bucket}: ${path} was left in place, because no backup has it`),
    ...plan.nowhere.map(({ bucket, path }) => `${bucket}: ${path} is named by a row, but the backup has no such file`),
  ];
  if (failures.length > 0) return fail(...failures, ...notes);
  return done(...notes);
}

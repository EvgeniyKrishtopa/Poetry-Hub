// Makes the two buckets of a target hold the pictures that its restored rows name.
import { findMissingPictures, pictureFile, pictureKey } from "./check-backup.mjs";
import { BUCKETS, listPictures } from "./dump-file.mjs";
import { done, fail } from "./result.mjs";
import { readJson } from "./run-psql.mjs";
import { listByHand, runSupabase } from "./supabase-cli.mjs";

const [PHOTOS_BUCKET, ILLUSTRATIONS_BUCKET] = BUCKETS;
const TARGET_PICTURES_QUERY = `
with files as (
  select bucket_id as bucket, name as path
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

function addKey(picture) {
  const key = pictureKey(picture);
  return { ...picture, key };
}

function removePicture(io, target, { key }) {
  const removal = runSupabase(io, target, ["storage", "rm", `ss:///${key}`, ...FLAGS]);
  return removal.ok;
}

// One by one with its own address: a recursive copy into an existing bucket adds the local folder's name to every path.
function uploadPicture(io, target, folder, picture) {
  const file = pictureFile(folder, picture);
  const recorded = ["--content-type", picture.type, "--cache-control", picture.cacheControl];
  const upload = runSupabase(io, target, ["storage", "cp", file, `ss:///${picture.key}`, ...recorded, ...FLAGS]);
  return upload.ok;
}

/** What one backup knows: the pictures it holds, and the keys of those it lists without holding them. */
function readCopies({ folder, tables }) {
  const listed = listPictures(tables);
  const missing = findMissingPictures(folder, listed);
  const saved = listed.filter((picture) => !missing.includes(picture)).map(addKey);
  return {
    saved: new Map(saved.map((picture) => [picture.key, picture])),
    lost: new Set(missing.map(pictureKey)),
  };
}

/** What has to be done, from what the target lists and names and from the two backups. */
function planPictures({ files, named }, chosen, safetyCopy) {
  const namedKeys = new Set(named.map(({ key }) => key));
  const listedKeys = new Set(files.map(({ key }) => key));

  const unnamed = files.filter(({ key }) => !namedKeys.has(key));
  const absent = named.filter(({ key }) => !listedKeys.has(key) || safetyCopy.lost.has(key));
  const uploads = absent.filter(({ key }) => chosen.saved.has(key));
  // Listed, but the file behind the listing is gone, and Storage refuses an upload to a listed path.
  const emptyListings = uploads.filter(({ key }) => listedKeys.has(key));
  return {
    removals: [...unnamed.filter(({ key }) => safetyCopy.saved.has(key)), ...emptyListings],
    uploads: uploads.map(({ key }) => chosen.saved.get(key)),
    onlyCopies: unnamed.filter(({ key }) => !safetyCopy.saved.has(key)),
    nowhere: absent.filter(({ key }) => !chosen.saved.has(key)),
  };
}

/**
 * Runs after the rows are committed at `target`. `chosen` is the backup they came from and `safetyCopy` the one made of the
 * target just before, each as `{ folder, tables }`. A file goes only when the safety copy holds it, which also keeps what a
 * reader uploaded since that copy was made. Tries every file before it answers.
 */
export function restorePictures(io, target, { chosen, safetyCopy }) {
  const state = readJson(io, target, TARGET_PICTURES_QUERY);
  if (!state.ok) {
    const hints = listByHand(target, BUCKETS);
    return fail("the list of pictures could not be read, so no picture was changed", ...hints);
  }
  const files = state.value.files.map(addKey);
  const named = state.value.named.map(addKey);
  const chosenCopies = readCopies(chosen);
  const safetyCopies = readCopies(safetyCopy);
  const plan = planPictures({ files, named }, chosenCopies, safetyCopies);

  io.report(`pictures: ${plan.removals.length} to remove, ${plan.uploads.length} to upload`);
  // Removals first: the upload cap counts an author's files, and it binds this command too.
  const notRemoved = plan.removals.filter((picture) => !removePicture(io, target, picture));
  const notUploaded = plan.uploads.filter((picture) => !uploadPicture(io, target, chosen.folder, picture));

  const notes = [
    ...plan.onlyCopies.map(({ bucket, path }) => `${bucket}: ${path} was left in place, because no backup has it`),
    ...plan.nowhere.map(({ bucket, path }) => `${bucket}: ${path} is named by a row, but the backup has no such file`),
  ];
  const failed = [...notRemoved, ...notUploaded];
  if (failed.length === 0) return done(...notes);
  const failures = [
    ...notRemoved.map(({ bucket, path }) => `${bucket}: ${path} could not be removed`),
    ...notUploaded.map(({ bucket, path }) => `${bucket}: ${path} could not be uploaded`),
  ];
  const buckets = failed.map((picture) => picture.bucket);
  const hints = listByHand(target, buckets);
  return fail(...failures, ...hints, ...notes);
}

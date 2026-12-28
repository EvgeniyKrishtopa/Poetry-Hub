// Uploads the pictures that the restored rows name. The reset before the restore has emptied both buckets.
import { pictureFile, pictureKey } from "./check-backup.mjs";
import { listNamedPictures, listPictures } from "./dump-file.mjs";
import { done, fail } from "./result.mjs";
import { LOCAL_TARGET, listByHand, runSupabase } from "./supabase-cli.mjs";

const FLAGS = ["--experimental", "--yes"];

// One by one with its own address: a recursive copy into an existing bucket adds the local folder's name to every path.
function uploadPicture(io, folder, picture) {
  const file = pictureFile(folder, picture);
  const address = `ss:///${pictureKey(picture)}`;
  const recorded = ["--content-type", picture.type, "--cache-control", picture.cacheControl];
  const upload = runSupabase(io, LOCAL_TARGET, ["storage", "cp", file, address, ...recorded, ...FLAGS]);
  return upload.ok;
}

/** Tries every picture before it answers. The backup was checked before, so each file it lists is there. */
export function uploadPictures(io, { folder, tables }) {
  const named = listNamedPictures(tables);
  const namedKeys = new Set(named.map(pictureKey));
  const listed = listPictures(tables);
  const listedKeys = new Set(listed.map(pictureKey));
  const uploads = listed.filter((picture) => namedKeys.has(pictureKey(picture)));
  const absent = named.filter((picture) => !listedKeys.has(pictureKey(picture)));

  io.report(`uploading ${uploads.length} pictures`);
  const failed = uploads.filter((picture) => !uploadPicture(io, folder, picture));
  const notes = absent.map(({ bucket, path }) => `${bucket}: ${path} is named by a row, but the backup has no such file`);
  if (failed.length === 0) return done(...notes);
  const failures = failed.map(({ bucket, path }) => `${bucket}: ${path} could not be uploaded`);
  const buckets = failed.map((picture) => picture.bucket);
  const hints = listByHand(LOCAL_TARGET, buckets);
  return fail(...failures, ...hints, ...notes);
}

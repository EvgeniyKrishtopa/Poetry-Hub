// `npm run db:list`: every backup on the disk. Reads the manifests only; a restore checks the files.
import { diskExists, withDisk } from "./backup-disk.mjs";
import { describeBackup, listBackups } from "./backup-folder.mjs";
import { done } from "./result.mjs";

export const NO_BACKUP = "there is no backup yet: make one with `npm run db:backup`";

export async function runList(io, { image }) {
  // Asked first, because opening a disk that does not exist creates it.
  if (!diskExists(image)) return done(NO_BACKUP);
  return withDisk(io, image, (mountPoint) => {
    const backups = listBackups(mountPoint);
    if (backups.length === 0) return done(NO_BACKUP);
    const lines = backups.map(describeBackup);
    return done(...lines);
  });
}

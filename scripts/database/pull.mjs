// `npm run db:pull`: a new backup of the hosted project, and that same backup restored into the local stack.
import { withDisk } from "./backup-disk.mjs";
import { makeBackup } from "./make-backup.mjs";
import {
  checkDocker,
  checkLocalStack,
  checkRepoMigrations,
  findHostedTarget,
  readAppliedMigrations,
} from "./project.mjs";
import { confirmByTyping } from "./prompts.mjs";
import { restoreLocally } from "./restore.mjs";
import { fail } from "./result.mjs";

const CONSENT = "yes";
const LOCAL_DATA_UNCHANGED = "the local data was not changed";

export async function runPull(io, { image, readLinkedRefFile, readRepoVersions }) {
  const project = findHostedTarget({ env: io.env, readLinkedRefFile });
  if (!project.ok) return project;
  const docker = checkDocker(io);
  if (!docker.ok) return docker;
  const stack = checkLocalStack(io);
  if (!stack.ok) return stack;

  const { target } = project;
  io.report(`all local accounts, poems and pictures will be erased and replaced with those of project ${target.ref}`);
  const consent = await confirmByTyping(io, CONSENT);
  if (!consent.ok) return fail(...consent.lines, LOCAL_DATA_UNCHANGED);
  const applied = readAppliedMigrations(io, target);
  if (!applied.ok) return fail(...applied.lines, LOCAL_DATA_UNCHANGED);
  // The restore checks this too, but only after the minutes that the backup takes.
  const checkout = checkRepoMigrations(applied.versions, readRepoVersions);
  if (!checkout.ok) return fail(...checkout.lines, LOCAL_DATA_UNCHANGED);

  // One session of the disk for both halves, so its password is typed once.
  return withDisk(io, image, (mountPoint) => {
    const backup = makeBackup(io, { source: target, projectRef: target.ref, migrations: applied.versions, mountPoint });
    if (!backup.ok) return fail(...backup.lines, LOCAL_DATA_UNCHANGED);
    const { name, manifest } = backup;
    io.report(`backup ${name} is complete`);
    return restoreLocally(io, { mountPoint, name, manifest, readRepoVersions });
  });
}

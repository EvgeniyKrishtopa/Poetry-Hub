// Puts one backup from the owner's encrypted disk into the local stack. Run by hand, never in CI:
// docs/environment.md, "Backups".
import { BACKUP_IMAGE } from "./database/backup-disk.mjs";
import { runRestore } from "./database/restore.mjs";
import { runCommand } from "./database/run-command.mjs";
import { readRepoVersions } from "./hosted-config/local-project.mjs";

const FIRST_ARGUMENT = 2;
const argv = process.argv.slice(FIRST_ARGUMENT);

await runCommand("db:restore", (io) => runRestore(io, { image: BACKUP_IMAGE, argv, readRepoVersions }));

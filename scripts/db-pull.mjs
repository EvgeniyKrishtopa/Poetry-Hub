// Replaces the local stack's data with a new backup of the hosted project. Run by hand, never in CI:
// docs/environment.md, "Backups".
import { BACKUP_IMAGE } from "./database/backup-disk.mjs";
import { runPull } from "./database/pull.mjs";
import { runCommand } from "./database/run-command.mjs";
import { readLinkedRefFile, readRepoVersions } from "./hosted-config/local-project.mjs";

await runCommand("db:pull", (io) => runPull(io, { image: BACKUP_IMAGE, readLinkedRefFile, readRepoVersions }));

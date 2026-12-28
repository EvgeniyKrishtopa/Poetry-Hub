// Copies the hosted database and both picture buckets onto the owner's encrypted disk. Run by hand, never in CI:
// docs/environment.md, "Backups".
import { BACKUP_IMAGE } from "./database/backup-disk.mjs";
import { runBackup } from "./database/make-backup.mjs";
import { runCommand } from "./database/run-command.mjs";
import { readLinkedRefFile } from "./hosted-config/local-project.mjs";

await runCommand("db:backup", (io) => runBackup(io, { image: BACKUP_IMAGE, readLinkedRefFile }));

// Shows every backup on the owner's encrypted disk. Run by hand, never in CI: docs/environment.md, "Backups".
import { BACKUP_IMAGE } from "./database/backup-disk.mjs";
import { runList } from "./database/list-backups.mjs";
import { runCommand } from "./database/run-command.mjs";

await runCommand("db:list", (io) => runList(io, { image: BACKUP_IMAGE }));

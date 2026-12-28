import { restoreSite, runCommand } from "./database/backups.mjs";

const [, , name] = process.argv;

runCommand(restoreSite, name);

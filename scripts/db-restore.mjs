import { restore, runCommand } from "./database/backups.mjs";

const [, , name] = process.argv;

runCommand(restore, name);

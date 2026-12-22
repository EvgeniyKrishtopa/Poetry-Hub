// Reads one public poem id of the hosted project, so Supabase Free does not pause it for a quiet week. Run by
// .github/workflows/keep-alive.yml and by hand: docs/environment.md, "Keep-alive".
import { pingDatabase } from "./keep-alive/ping.mjs";

const { ok, lines } = await pingDatabase({ env: process.env, fetchApi: fetch });
const print = ok ? console.log : console.error;
for (const line of lines) print(line);
process.exitCode = ok ? 0 : 1;

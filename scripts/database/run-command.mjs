// What the entry scripts (scripts/db-*.mjs) share: the real outside world, the printing and the exit code.
import { spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

import { describeError, fail } from "./result.mjs";

export async function runCommand(name, work) {
  const io = {
    spawn: spawnSync,
    env: process.env,
    now: () => new Date(),
    wait,
    terminal: { input: process.stdin, output: process.stdout },
    // A backup takes minutes, so each step is announced when it starts.
    report: (line) => console.log(`${name}: ${line}`),
  };
  let result;
  try {
    result = await work(io);
  } catch (error) {
    const line = describeError(error);
    result = fail(line);
  }
  const print = result.ok ? console.log : console.error;
  for (const line of result.lines) print(`${name}: ${line}`);
  process.exitCode = result.ok ? 0 : 1;
}

// What the owner has to type before a command erases something.
import { createInterface } from "node:readline";

import { fail } from "./result.mjs";

/** The typed line; undefined when the owner leaves with Ctrl+C or Ctrl+D. */
function readAnswer({ input, output }, question) {
  return new Promise((resolve) => {
    const reader = createInterface({ input, output, prompt: question });
    reader.once("line", (line) => {
      resolve(line);
      reader.close();
    });
    // The reader closes after a line too; the promise then keeps the line it already has.
    reader.once("close", () => resolve(undefined));
    reader.prompt();
  });
}

/** Succeeds only when exactly `expected` was typed by hand. */
export async function confirmByTyping({ terminal }, expected) {
  // An answer from a pipe or a file comes from nobody who has read the question.
  if (!terminal.input.isTTY) return fail("the command asks a question: run it in a terminal");
  const question = `type ${expected} to go on: `;
  const answer = await readAnswer(terminal, question);
  // Nobody pressed Enter, so the next message would continue the question's own line.
  if (answer === undefined) terminal.output.write("\n");
  if (answer !== expected) return fail(`the answer was not ${expected}`);
  return { ok: true };
}

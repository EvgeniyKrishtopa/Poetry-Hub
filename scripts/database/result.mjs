// The shape every step of the backup commands answers with: `{ ok, lines }`, the lines ready to print.

export function done(...lines) {
  return { ok: true, lines };
}

export function fail(...lines) {
  return { ok: false, lines };
}

/** Only the error's code or type: its message may quote a path, a command or what the command printed. */
export function describeError(error) {
  const reason = error.code ?? error.name;
  return `stopped by an unexpected error (${reason})`;
}

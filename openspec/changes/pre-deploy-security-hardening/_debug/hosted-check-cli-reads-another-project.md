# The hosted check can read migrations from another project than the settings

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-12-01
- Limit in force: `maxFixAttempts: 2`

## Failure

DR-04 (deep review): `check:hosted` does not pin the Supabase CLI to `SUPABASE_PROJECT_REF`. Its guard reads
`SUPABASE_PROJECT_ID` from the shell and the link file, but the CLI also reads it from an env file, so
`migration list --linked` can read another project's migrations while the settings come from the named one.

## Reproduce

A scratch folder with `supabase/config.toml`, a link file holding a well-formed ref, and `.env.local` holding
`SUPABASE_PROJECT_ID=from-env-file` (deliberately malformed, so the CLI stops before any network call). The local CLI
2.120.0, run from that folder with a fake token: `supabase migration list --linked`. Twice: `InvalidProjectRefError`,
so the env file's value beat the link file. With `--workdir` from another folder the env file was not read; the
script runs the CLI from the repository root without it.

## Attempt 1 — 2026-12-01

- Isolated to: `scripts/check-hosted-config.mjs` (`listMigrations` starts the CLI with the inherited environment).
- Hypothesis: the guard copies the CLI's lookup order and misses the env files; a child environment that sets
  `SUPABASE_PROJECT_ID` itself wins over both the files and the link.
- Expected effect: the CLI is started with `SUPABASE_PROJECT_ID` equal to `SUPABASE_PROJECT_REF`; in the scratch
  folder the same command with that variable set no longer uses the env file's value.
- What actually happened: run through `listMigrations` with the same folder and CLI, the CLI went on to connect to the
  ref passed in (it stopped on the network, not on the env file's ref). Unit tests assert the child environment.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 3 no criterion covered
- Criterion touched: FR-14

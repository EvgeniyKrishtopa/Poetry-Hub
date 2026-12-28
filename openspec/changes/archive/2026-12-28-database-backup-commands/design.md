# Design

> **2026-12-28, owner:** the restore into the hosted project (FR-5, group 4) was dropped before it was built. What is said about it
> below was not built. `db:restore` takes only a backup's name and restores locally.

## Context

See proposal.md, Why. Checked on 2026-12-28 against CLI 3.7.0, Postgres 17.12 and the local stack:

- `supabase db dump --remote=<ref>` needs Docker and no database password: after `supabase login` the CLI signs in with a
  temporary login. Two dumps at once break each other's login, so they run one after another.
- A data dump holds `public`, `auth`, `storage` and `supabase_functions` rows as `COPY` blocks, empty tables included. The
  migration history is not in it. `storage.objects` rows carry each picture's path, size, type and cache time.
- The host has no `psql`; the local stack's database container has 17.12.
- The role `postgres` is no superuser, locally or hosted. Locally it may set `session_replication_role = replica` and
  truncate the `auth` tables. The hosted role is documented to allow the first; nothing hosted was tried.
- `truncate` refuses `auth.users` unless every table that points at it is in the same statement, empty or not.
- Without `ON_ERROR_STOP` psql goes on after a refused row, reads the next `COPY` block's lines as SQL and exits 0.
- CLI 3.7 has no flag that names the local target: a command without `--remote` is local.
- With `VERBOSITY sqlstate` psql reports a refused row as `ERROR:  23505` and nothing else: no row, no address.
- The Storage policies decide by the folder's name, not by the file's owner, so a picture uploaded by the CLI still
  belongs to its author.
- `check:hosted` is the pattern for a tested script: a thin entry and modules with `spawn`, `env` and files passed in.

## Goals / Non-Goals

**Goals:** a backup that proves itself complete; a restore exercised for real on the local database; no way to change the
hosted project by a typo.

**Non-Goals:** restoring structure or settings; incremental backups; parallel dumps; Windows or Linux (the encrypted disk
is a macOS feature); databases too large for memory (Supabase Free stops at 500 MB, today's dump is under 1 MB).

## Decisions

### D1. Modules

```
scripts/db-backup.mjs, db-restore.mjs, db-pull.mjs, db-list.mjs
                    entries: real spawn, files, terminal; print lines, set the exit code
scripts/database/
  result.mjs        the `{ ok, lines }` answer of every step
  run-command.mjs   what the entries share: the real outside world, the printing, the exit code
  supabase-cli.mjs  starts the CLI: `npx --no`, hosted target always named, error text dropped (the migration list alone
                    goes through hosted-config/list-migrations.mjs)
  project.mjs       tools running, linked ref, repository and applied migrations
  backup-disk.mjs   open, create and close the disk
  backup-folder.mjs what a backup folder holds: file names, the manifest, the list of backups with their state
  dump-file.mjs     pure: split a data dump into tables, count rows, list the pictures
  check-backup.mjs  the checks of FR-2, for a new backup and for a chosen one
  make-backup.mjs   the steps of one backup inside an open disk; db:backup
  list-backups.mjs  db:list
  load-script.mjs   pure: build the psql input for a local or a hosted target
  run-psql.mjs      run psql in the container, report the failing table
  pictures.mjs      compare a bucket with the target's rows, remove and upload
  restore.mjs       the local and the hosted restore
  pull.mjs          db:pull: the question, then a backup and its local restore in one disk session
  prompts.mjs       ask for a typed answer; ask for a password without showing it
```

Entries import these; `make-backup` and `restore` use the others; nothing here is imported by `src/`. Every step returns
`{ ok: true, … }` or `{ ok: false, lines }`, as `check:hosted` does.

The readers of the linked ref and of the repository's migration versions move out of `scripts/check-hosted-config.mjs`,
which runs on import, into `scripts/hosted-config/local-project.mjs`; both commands use them. `listMigrations` and
`parseAppliedVersions` are reused, and their `ReadError` is caught in `project.mjs`.

The target is one object, built once by the entry: `{ kind: "local" }` or `{ kind: "hosted", ref, connection }`.
`load-script`, `run-psql` and `pictures` take that object, so the clean-up meant for the local copy cannot be sent over
the hosted connection. `db reset` and `migration up` are functions without a target parameter: there is no way to ask
for a hosted one. Reading the migration list stops after 2 minutes, a dump after 10; copies, the reset and migrations
have no limit, because stopping them halfway is worse than waiting, and Ctrl+C is there. A CLI major after 3 may change
what "no target" means, so a test fails when `package.json` leaves `^3`.

### D2. One disk session per command

The image is `~/Documents/PoetryHubBackups.sparsebundle` (AES-256, 2 GB at most, grows as needed), as made by hand on
2026-12-28. The entries pass in that path and the hosted project as the source. `make-backup` takes both as parameters,
so a check with test data copies the local stack into another image in the scratchpad, and a backup with seeded accounts
never lies next to the real ones. The folder to write to is the one `hdiutil info` reports for that image, never a guess
by the name in `/Volumes`. The same answer says whether the image is encrypted; one that is not is closed again unused.
A command opens the disk once and closes it in a `finally`, unless it was open before; a disk
that does not close is an error, because it stays readable. Closing is tried three times, a second apart: on 2026-12-28
macOS itself once held the disk for a moment, and a whole run ended as failed. `db:pull` and a hosted restore make their backup inside the
same session, so the owner types the disk password once. `hdiutil` asks for it itself; the scripts never see it. After
Ctrl+C the disk can stay open; the next run says so and how to close it.

One function lists the folders with a state: complete, not finished, or no manifest. `db:list` prints all of them;
`db:restore` offers the complete ones. `db:list` does not run the checks of D3: they read every file, and a restore repeats
them anyway. Opening for a list never creates the disk.

### D3. A backup is checked against its own data, twice

The folder is `<date>_<time>.partial` until the checks of FR-2 pass, then it is renamed. The list of pictures comes from
the dump's `storage.objects` rows, not from a second listing: rows and files are compared at one moment, sizes included.
Files are copied bucket by bucket; one that is missing afterwards is tried once more by itself, so a single bad file does
not cost the others. A bucket with no rows is not copied. The manifest holds the row count of every table, so
`check-backup` finds a data file cut short later. It runs on the chosen backup, and the psql input is built, before the
question (hosted) and before the reset (local): nothing irreversible starts on a backup that cannot be finished.

A hosted restore treats the fresh backup as a safety copy: all three dumps are required, a lost picture is named in the
summary and accepted by typing the ref. No other failed check is accepted. Such a copy gets its final name, and its
manifest names the lost pictures, so it is accepted later as the way back. `db:backup` and `db:pull` accept no loss.
Requiring a complete one would block the restore exactly when the project is damaged. When a dump itself fails, the way
out is a new project (migrations pushed, then this command); the docs say so.

### D4. The restore sends rows, not the dump file

`load-script` takes only the `COPY` blocks of the wanted tables and builds its own psql input. psql always runs with
`ON_ERROR_STOP=1` and `VERBOSITY=sqlstate`; the first is what makes a refused row stop the run, so it is an argument of
`run-psql` itself and has its own test.

1. `begin`, `set local session_replication_role = replica`;
2. one `truncate` without `cascade`, the same for both targets: every `public` table and the `auth` tables that point at
   an account, from a named list. A table that Supabase adds later and that is not on the list makes the statement fail
   instead of being emptied silently. Provider settings and the audit log do not point at accounts and are not touched;
3. per table, an `\echo` marker and the `COPY` block; the last marker before a failure names the table. Every step has a
   marker, the opening one included. A marker is a number, because psql runs a shell command it finds between backquotes;
4. the token columns of `auth.users` become empty strings, not nulls, because Supabase Auth cannot read null there;
5. `commit`, then a last marker. Its absence after a lost connection means "unknown", not "nothing changed". The advice is
   to run the same restore again: it ends in the same state whether or not the first one was committed.

Loaded from `auth`: `users` and `identities`, and for hosted also `mfa_factors` and the recovery codes. Sessions and
refresh tokens are not: restoring them would revive a session that a password change (ADR 0022) or the admin ended
since. The price is that everybody signs in again, which most would have to do anyway, because their tokens have changed
since.

An error in an `auth` table or in the `truncate` adds a hint: Supabase upgrades that schema by itself, so an old backup
may not fit; the fresh backup and the error code are what to look at.

For a local target the rows of `users` and `identities` are rewritten before psql gets them: a named list of columns is
kept, the address and the profile data are made up, and everything else is left out. An `update` after the load would do
the same to the tables, but the server logs a row that it refuses, with the real address in it, whatever psql prints. A
list of what to keep also leaves out a personal column that Supabase adds later.

The parser refuses a row with a raw carriage return. A dump writes it as `\r`; psql takes `\.` and a carriage return for
the end of the table and would run the next line of a changed file as a command. The built script carries the target it
was built for, so rows prepared for one target cannot be sent to another.

Alternative: `psql --file data.sql`, as Supabase documents. Rejected: it cannot leave anything out, runs into rows that
already exist, and executes whatever the file says.

### D5. Local restore

`npx supabase db reset --no-seed --version <last migration of the backup>`, then D4, then `npx supabase migration up`
for later repository migrations, then the pictures. The seed is skipped because it refuses real accounts and would mix
test authors in. The command refuses a CLI of another major version than 3 before it opens the disk: before version 3 a
storage command without `--remote` went to the linked project, and an old installation would upload there.

### D6. Hosted restore

psql runs in the local container and connects to the session pooler. Host, port and user come from
`supabase/.temp/pooler-url`, written by `supabase link`; the command refuses when its user does not end in the linked
ref. The password goes through `PGPASSWORD`, handed to the container by name (`docker exec -e PGPASSWORD`), so no
argument holds it. The host must end in `.pooler.supabase.com`, and `sslmode=require` encrypts the connection. It does
not prove who the server is: that needs Supabase's CA file, which the owner would download and keep current. Accepted
for a command run a few times a year from home. The 10-minute limit after the fresh backup keeps small what readers can
write into no backup at all; it counts from the start of the fresh data dump, because that is the moment the rows were
read. Alternative: `supabase db query --remote`, which needs no password. Rejected: it does not take `COPY` data, and
one transaction over many calls is not possible.

### D7. Pictures after rows

The target decides, read after the commit: files in `storage.objects`, and paths named by `author_profiles.photo_path` and
`poems.illustration_path`. Two backups are read: the chosen one, and the fresh one as the safety copy. A local restore has
no fresh backup and needs none, because the reset has emptied the buckets.

- Removed: files that no row names and that the fresh backup holds.
- Left in place, with a note: any other file that no row names, because the bucket has its only copy. Either the fresh
  backup could not copy it, or a reader uploaded it after that backup. Comparing times instead was rejected: a file from
  between the fresh backup and the transaction is older than the transaction and saved nowhere.
- Uploaded: named paths that have no file, and named paths that the fresh backup could not copy and the chosen backup has.
  The latter are removed first, because their listing outlived the file.
- A named path that neither has: a note, not a failure, because no second run could fix it.

Files go one by one with an explicit path, type and cache time: a recursive copy into an existing bucket adds the local
folder's name to every path. Both commands get `--yes`: without a terminal CLI 3.7 skips an unconfirmed removal and exits 0. One file takes one to two seconds; acceptable for tens of pictures. Rows come first because
the upload cap (ADR 0026) counts an author's poems, and it binds the CLI too. A profile names at most one picture and so
does a poem, so the cap can never refuse one of them. A leftover file that no row names stays in the backup only.

### D8. ADR 0038

"Backups are made by hand on an encrypted disk, and local data never goes to the hosted project": records the missing
push command, the data-only restore, the cleaned local copy, and accepted risk A04-1 of `docs/security-post-deploy.md`.
It also records that a dump passes through Docker's log for a moment (Risks).

The row of A04-1 says to reopen when backups live outside Supabase, which they now do. It stays accepted: the disk is
encrypted, and the same file holds the readers' addresses themselves, so a keyed hash would hide little. Its new signal: a
copy leaves that disk.

## Flows

Making a backup (`db:backup`; the other two run the same steps inside their own disk session, and a hosted restore goes on
after a lost picture, D3):

```mermaid
sequenceDiagram
  actor Owner
  participant Cmd as db:backup
  participant Disk as Encrypted disk
  participant CLI as Supabase CLI
  participant Hosted as Hosted project
  Cmd->>Cmd: linked? Docker running?
  alt no
    Cmd-->>Owner: what to run, exit 1
  end
  Cmd->>CLI: migration list (before the disk: a missing login or network costs no password)
  CLI->>Hosted: read
  alt cannot be read
    Cmd-->>Owner: the command to run by hand, exit 1
  end
  Cmd->>Disk: open or create (hdiutil asks for the disk password)
  alt refused
    Cmd-->>Owner: disk not opened, exit 1
  end
  loop roles, structure, data, one after another
    Cmd->>CLI: db dump
    CLI->>Hosted: read
    CLI->>Disk: file in <name>.partial
    alt failed or empty
      Cmd-->>Owner: the step and the command to run by hand, exit 1
    end
  end
  Cmd->>CLI: storage cp, per bucket
  CLI->>Hosted: read
  CLI->>Disk: pictures
  Cmd->>Disk: check, write the manifest
  alt a picture is missing or has another size
    Cmd->>CLI: that one again
    Cmd-->>Owner: still missing: bucket and path, name stays .partial, exit 1
  end
  Cmd->>Disk: rename, close
  Cmd-->>Owner: name and numbers
```

Hosted restore:

```mermaid
sequenceDiagram
  actor Owner
  participant Cmd as db:restore --target hosted
  participant Disk as Encrypted disk
  participant CLI as Supabase CLI
  participant DB as Hosted database
  participant St as Hosted Storage
  Owner->>Cmd: --backup <name>
  Cmd->>Cmd: linked? local stack running (its psql is used)? pooler address of this project?
  alt no
    Cmd-->>Owner: what to run, exit 1
  end
  Cmd->>Disk: open, check the chosen backup
  alt none by that name, or damaged
    Cmd-->>Owner: list of backups or what is missing, exit 1
  end
  Cmd->>CLI: migration list
  alt migrations differ or cannot be read
    Cmd-->>Owner: names them, exit 1
  end
  Cmd->>CLI: fresh backup (diagram above)
  alt a dump failed
    Cmd-->>Owner: failed step, exit 1
  end
  alt more than 10 minutes since the fresh data dump began
    Cmd-->>Owner: nothing changed, why, exit 1
  end
  Cmd-->>Owner: refs, dates, numbers now and after, pictures that could not be saved
  Owner->>Cmd: types the ref
  alt anything else, or no terminal
    Cmd-->>Owner: nothing changed, exit 1
  end
  Owner->>Cmd: database password (not shown)
  alt more than 10 minutes since the fresh data dump began
    Cmd-->>Owner: nothing changed, run again, exit 1
  end
  Cmd->>DB: one transaction (D4)
  alt password or row refused
    DB-->>Cmd: error code, rolled back
    Cmd-->>Owner: table or password hint, nothing changed, exit 1
  else connection lost, no last marker
    Cmd-->>Owner: result unknown, pictures not touched, run the same command again, exit 1
  end
  Cmd->>St: remove what no row names and a copy exists of, upload what is missing, try every file
  alt some pictures failed
    Cmd-->>Owner: their paths, run the same command again now, exit 1
  end
  Cmd->>Disk: close
  Cmd-->>Owner: done, redeploy the site
```

Pull, and a local restore from the reset on:

```mermaid
sequenceDiagram
  actor Owner
  participant Cmd as db:pull
  participant CLI as Supabase CLI
  participant Disk as Encrypted disk
  participant Local as Local stack
  Cmd->>Local: running? (and is a hosted project linked?)
  alt no
    Cmd-->>Owner: what to run, exit 1
  end
  Cmd-->>Owner: local data will be erased, type yes
  Owner->>Cmd: yes
  Cmd->>CLI: migration list
  alt cannot be read, or has a migration this checkout does not have
    Cmd-->>Owner: the reason, local data unchanged, exit 1
  end
  Cmd->>CLI: backup of the hosted project (first diagram)
  alt incomplete
    Cmd-->>Owner: failed step, local data unchanged, exit 1
  end
  Cmd->>Disk: check the backup, build the psql input
  Cmd->>Local: reset without the seed, one transaction
  alt load fails
    Cmd-->>Owner: table, local database is empty, npx supabase db reset, exit 1
  end
  Cmd->>Local: later migrations
  alt a migration fails
    Cmd-->>Owner: data loaded on the older structure, exit 1
  end
  Cmd->>Local: pictures
  alt a picture fails
    Cmd-->>Owner: path, restore the same backup again, exit 1
  end
  Cmd->>Disk: close
  Cmd-->>Owner: numbers, how to get the test data back
```

## Risks / Trade-offs

- [The hosted restore is untested on a hosted project] → task 2.4 runs the hosted variant of the load script on the
  local database too, under the same role; whether the hosted role allows it, only a rehearsal on a throwaway project
  can show (the open question of the proposal). Until then the docs call the hosted restore unrehearsed.
- [With hundreds of pictures the fresh backup alone may take the 10 minutes] → nine pictures today; the limit is one named
  constant, and the command says why it stopped.
- [A hosted restore undoes what happened since the backup: deleted accounts and poems return, later bans are gone] → the
  summary shows both dates; the docs say to repeat bans and deletions made since then, which the fresh backup still holds.
- [Everybody is signed out by a hosted restore] → accepted: the alternative revives closed sessions.
- [What readers write between the fresh backup and the restore is lost] → at most 10 minutes; the docs advise a quiet
  hour.
- [Rows restored, pictures failed] → exit code and the path. The second run is a full restore again and discards what was
  written in between, so the message says to run it at once.
- [The local database holds data that is not public: moderation records, restrictions, draft profiles with no name] → on
  the owner's machine only, without addresses, sessions or second factors; `npx supabase db reset` removes it.
- [Supabase changes its `auth` schema] → the restore fails as a whole, with the hint of D4; the rehearsal would show it.
- [A CLI upgrade changes the dump's format] → a dump without the accounts, profiles, poems or list of files fails the
  backup, loudly.
- [The local stack listens on every network interface with Supabase's well-known password, so on a shared network another
  device may read the local copy unless a firewall blocks it] → accepted for a machine at home; the docs advise the macOS
  firewall, `npx supabase stop` on a network of others, and `npx supabase db reset` when the copy is no longer needed.
- [Docker logs what the dump container prints, so for a few seconds the data lies on the Mac outside the encrypted disk] →
  accepted: checked on 2026-12-28 with CLI 3.7.0, the container and its log are deleted at once, the hand procedure did
  the same, and FileVault encrypts that disk while the Mac is off. ADR 0038 records it.
- [The disk password is lost] → every backup is lost; the docs tell the owner to keep it in the password manager.

## Migration Plan

Nothing is deployed: the scripts run on the owner's machine. Rollback is a revert of the merge. The first `db:backup`
after the merge replaces the hand-made backup of 2026-12-28 as the newest one.

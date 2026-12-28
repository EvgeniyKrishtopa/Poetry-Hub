# Tasks

No automated test touches Docker, the encrypted disk, the network or a real project: `spawn`, clock and terminal are passed
in, and files live in a temporary folder.
Manual checks of groups 1 to 5 use the local stack and invented data. Group 6 is the owner's: 6.1 and 6.2 only read the live
project, 6.3 writes to a throwaway one. Nothing here writes to the live project.

## 1. Backup <!-- judgement-heavy -->

- [x] 1.1 `scripts/database/dump-file.mjs`: split a data dump into tables, count rows, list the pictures with path, size, type and cache time (design D3) (FR-1, FR-2); verify with tests on an invented dump: an empty table, a value with an escaped tab, a line holding only `\.`, a dump without `public.poems`
- [x] 1.2 `hosted-config/local-project.mjs` (moved readers), `supabase-cli.mjs` and `project.mjs` (design D1) (FR-1, NFR-1, NFR-3); verify with tests: `check:hosted` tests still pass, the CLI is always started with `--no`, a hosted call always names its target and a local call has none, its error text is dropped, not linked, Docker stopped, `package.json` keeps the CLI on major 3
- [x] 1.3 `backup-disk.mjs`, `backup-folder.mjs` and `check-backup.mjs`: open, create and close the disk, leave an open one open; the folder from `hdiutil info`; list the backups with their state; the manifest; the checks (design D2, D3) (FR-2, NFR-2); verify with tests: first run, disk already open, a plain folder with the disk's name, a disk that does not close, `.partial` and manifest-less folders marked as not restorable, a lost picture, a data file cut short, the disk closed after a failure
- [x] 1.4 `make-backup.mjs`, `db-backup.mjs` and the `db:backup` script (FR-1, FR-2, NFR-1, NFR-2, NFR-3); verify with tests: dumps strictly one after another, each failing step named with the folder left `.partial`, a missing picture tried once more, a wrong-sized one, an empty bucket, no CLI error text in the output, every written path inside the disk
- [x] 1.5 `db-list.mjs` and the `db:list` script (design D2) (FR-9, NFR-3); verify with tests: the three kinds of folders, newest first, no disk and an empty disk, a refused password, the disk closed afterwards, no Docker or CLI call
  - Result (2026-12-28), group 1: the tests above pass; 15 deliberate breakages of the code were each noticed by a test.
    Beyond the tests, the real `hdiutil`, Docker and CLI copied the seeded local stack onto throwaway images in the
    scratchpad: disk created, opened again, listed and closed each time; a wrong password and an unencrypted disk refused;
    10 poems, 7 accounts and one uploaded picture accepted by `checkChosenBackup`. The password came from the script, not
    the terminal. Not run: the two commands against the hosted project and the owner's disk (task 6.1)

## 2. Local restore <!-- judgement-heavy -->

- [x] 2.1 `load-script.mjs`: the psql input of design D4 for the local target, clean-up of NFR-4 included, and for the hosted one (FR-4, NFR-4); verify with tests: tables emptied in one statement, one transaction, no `storage`, session or token block and no filled token column for either target, second factors for hosted only, the clean-up for local only, the last marker after `commit`
- [x] 2.2 `run-psql.mjs` and `pictures.mjs` (design D4, D7) (FR-4, FR-6, NFR-1); verify with tests: `ON_ERROR_STOP=1` always passed, the failing table is named and the row is not, no last marker means unknown, a file that no row names is not uploaded, a listed file that the fresh backup could not copy is replaced, a file that the fresh backup does not hold is left with a note, a named path without a file gives a note, removals before uploads, every file tried, recorded type and cache time passed, failed uploads named, a second run uploads only what is missing
- [x] 2.3 `restore.mjs` (local part), `db-restore.mjs` and the `db:restore` script (FR-3, FR-8, NFR-3); verify with tests: missing and unknown `--target` and `--backup` change nothing and print the list, a stopped local stack is reported before the disk opens, a newer backup is refused, the chosen backup is checked before the reset, the reset is never given a target, later migrations applied after the data, a failed later migration
- [x] 2.4 On the local stack, with a script in the scratchpad that copies the seeded local data into a separate disk image there (never the owner's disk, design D2) (FR-4, FR-6, FR-8, NFR-4): restore it locally; verify the row counts equal the manifest's for every loaded table and are zero for the ones NFR-4 leaves out, and an author's page and a poem with an illustration open; break one row and verify the message names the table only; remove a picture from the backup and verify the restore refuses it before the reset; run the hosted variant of the load script against the local database and verify the second factor is there and no session is; then bring the test data back with `npx supabase db reset`
  - Result (2026-12-28), group 2: the tests above pass; 27 deliberate breakages of the code were each noticed by a test.
    On the local stack, with a backup of it on a throwaway encrypted image in the scratchpad: the restore took 13 to 53
    seconds; every loaded table had the manifest's count, sessions, tokens, second factors and `banned_emails` were empty; a
    search of all `public` and `auth` rows found no address outside `example.test`; Supabase Auth read every account; the
    author's page and the poem's page with its illustration answered 200, and so did both pictures. A row given twice was
    refused with the table and the code only, and left the database empty; a picture taken out of the backup stopped the
    restore before the reset; a backup one migration older got that migration on top. An old unnamed file was removed, a
    newer one stayed, a listed one was uploaded again, one without another copy was left with a note. The hosted variant of
    the load script brought the second factor and the addresses back and no session. `npx supabase db reset` brought the test
    data back; then the owner's own local rows were loaded again from a copy made before.
    After the review fixes (`_debug/`), run again on the local stack: the full restore (12 seconds, same counts, no address
    outside `example.test`, every account read by Supabase Auth), a refused poem row, and two refused account rows, which left no
    address in the database's own log. Of two files that no row names, the one in the safety copy was removed and the other
    stayed with a note, which replaces the rule by age above. 41 deliberate breakages were each noticed by a test. Not run: a sign-in on the local
    copy (the local captcha refuses a scripted one; task 6.2), anything against a hosted project

## 3. Pull <!-- judgement-heavy -->

- [x] 3.1 `prompts.mjs`, `db-pull.mjs` and the `db:pull` script (FR-7, NFR-3); verify with tests: `yes` goes on, anything else, an empty answer and a run without a terminal change nothing, a stopped stack is reported before the question, a failed backup leaves the local data alone
  - Result (2026-12-28), group 3: the tests above pass; of 20 deliberate breakages 19 were noticed by a test, the other is the
    entry not handing on the reader of the link file, which stops the command before the question. In a real terminal, with
    a throwaway encrypted image in the scratchpad and the local stack read as the source: `yes`, then the disk password typed
    for `hdiutil`, for a new disk and for an existing one, and the disk closed afterwards; Ctrl+C, a wrong disk password and
    an answer from a pipe each ended with exit code 1 and no step of the restore. The steps that change the local stack were
    not run there but written down; the same code ran for real in task 2.4. Not run: the command against the hosted project
    (task 6.2). The password prompt of `prompts.mjs` belongs to group 4, the only one that needs it.
    After the review: an older checkout is refused before the backup, every early end says that the local data is unchanged,
    and a failed reset names the restore to run. 10 more deliberate breakages were each noticed by a test. The terminal check
    was not repeated after these fixes, which do not touch the question or the disk's password

## 4. Hosted restore <!-- judgement-heavy -->

- [ ] 4.1 `restore.mjs` (hosted part) (design D6) (FR-5, NFR-1); verify with tests: the order of the steps, differing migrations, a stopped local stack, a failed dump, a lost picture named in the summary and in the manifest, such a backup accepted later, a backup of another project, a wrong ref, no terminal, a summary or a password more than 10 minutes after the fresh data dump began, a fresh dump without `public.poems`, a pooler address of another project or host, a lost connection, a refused password, the password absent from every argument and every printed line, the redeploy reminder <!-- deferred: docs/deferred.md -->

## 5. Docs and verification <!-- isolated -->

- [x] 5.1 ADR 0038 (design D8); section 8 of `docs/pre-deploy-checklist.md`: the commands first, the hand procedure kept for the backup of 2026-12-28 and for a machine without the repository, what to repeat after a hosted restore, the new-project route, the hosted restore called unrehearsed until 6.3; `docs/environment.md`; the `scripts/tests` line of `docs/testing.md`; the local copy on a shared network (design, Risks); row A04-1 of `docs/security-post-deploy.md`; Commands in `CLAUDE.md`; the comment on the `scripts/tests` include in `vitest.config.mts` (FR-1, FR-3, FR-5, FR-7)
- [x] 5.2 Test that no workflow runs a `db:` script and that `package.json` has the four scripts and no `db:push` (NFR-3)
- [x] 5.3 Verification: `npm run typecheck && npm run lint && npm run test:coverage && npm run build && npm run knip` pass, `package.json` gained four scripts and no package, and each scenario of the spec is matched to a test, a manual result or a task of group 6 (FR-1 to FR-9, NFR-1 to NFR-4)

## 6. Owner's runs <!-- judgement-heavy -->

- [ ] 6.1 Owner: run `npm run db:backup`; verify the printed numbers equal the site's poems, authors and pictures, and the disk is closed afterwards; then run `npm run db:list` and verify it shows this backup and the hand-made one of 2026-12-28 (FR-1, FR-9) <!-- deferred: docs/deferred.md -->
- [ ] 6.2 Owner: run `npm run db:pull`; verify the local site shows the hosted poems and pictures, a count finds no address outside `example.test`, no session and no second factor locally, and Google sign-in opens the owner's own profile (FR-7, NFR-4) <!-- deferred: docs/deferred.md -->
- [ ] 6.3 Owner, if the open question is answered yes: rehearse on a throwaway Supabase project with the test data and the separate image of 2.4: create it, link it, push the migrations, restore, compare the numbers and the pictures; then link the real project back and delete the throwaway one (FR-5, FR-6) <!-- deferred: docs/deferred.md -->

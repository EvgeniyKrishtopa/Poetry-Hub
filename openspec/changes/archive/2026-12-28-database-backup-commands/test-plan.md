# Test Plan

One row per acceptance criterion (the scenarios of the delta spec). Unit: a pure function on an invented dump. Integration: a
command or module with `spawn`, clock and terminal passed in and files in a temporary folder, so nothing touches Docker, the
encrypted disk or a project.
End-to-end: by hand, recorded in the task it names. "Owner" rows are tasks of group 6.

| Requirement | Tests | Level |
|---|---|---|
| FR-1 numbers match the site | `dump-file` counts skip a profile without names and a leftover illustration, and list both; owner compares with the site, task 6.1 | unit, end-to-end |
| FR-1 first run | `backup-disk` creates an AES-256 image; `db:backup` writes three dumps, pictures and the manifest, prints the numbers, closes the disk | integration |
| FR-1 next run | `db:backup` with one backup on the disk makes a second folder and writes nothing into the first | integration |
| FR-1 disk already open | `backup-disk` leaves an open disk open | integration |
| FR-1 not linked | `db:backup` stops before the disk, says how to link | integration |
| FR-1 Docker is not running | `db:backup` stops before the disk, says to start Docker | integration |
| FR-2 a dump fails | `make-backup`, one case per dump: failed and empty; step named, `.partial` kept, disk closed, next dump not started | integration |
| FR-2 a picture is missing | `make-backup` tries it once more, then fails naming bucket and path; same for a wrong size | integration |
| FR-2 the data has no list of files | `make-backup` refuses a dump without `storage.objects`, and one without any table | integration |
| FR-2 empty bucket | `make-backup` starts no copy for it and succeeds with zero photos | integration |
| FR-2 a backup damaged later | `check-backup` refuses a lost picture and a data file cut short; by hand in task 2.4 | integration, end-to-end |
| FR-2 restore named after an incomplete backup | `db:restore` refuses a `.partial` name and a folder with no manifest, lists the others | integration |
| FR-3 no arguments | `db:restore` prints the usage and both backups with date, source project and numbers, starts no writing command, exits 1 | integration |
| FR-4 restored rows | `load-script` empties in one statement and loads every wanted block inside one transaction; row counts equal the manifest's, task 2.4 | unit, end-to-end |
| FR-4 an error in the middle | `run-psql` always passes `ON_ERROR_STOP=1`, names the last table marker; `restore` starts no later step; a broken row by hand, task 2.4 | integration, end-to-end |
| FR-4 an unused link in an account row | `load-script` empties the token columns for either target; checked in the database, task 2.4 | unit, end-to-end |
| FR-6 a file nobody refers to | `pictures` does not upload it and succeeds | integration |
| FR-6 an upload fails | `pictures` tries the other seven, names the failed one; the second run uploads one file | integration |
| FR-6 a row names a picture that the backup never had | `pictures` succeeds with a note | integration |
| FR-7 pull | `db:pull` backs up, then restores that same backup; the local site by hand, task 6.2 (owner) | integration, end-to-end |
| FR-7 any other answer | `db:pull` with "no", "YES " and an empty answer starts nothing | integration |
| FR-7 the backup fails | `db:pull` never starts the reset and says that the local data is unchanged: a failed dump, an unexpected error, a disk that is not opened or not encrypted | integration |
| FR-7 the checkout is older than the hosted project | `db:pull` names the migration, opens no disk, starts no dump | integration |
| FR-7 the local stack is stopped | `db:pull` says so before the question | integration |
| FR-8 older backup | local `restore` resets to the backup's last migration, loads, then applies the later ones, in that order | integration |
| FR-8 a later migration fails on real data | local `restore` names the step and says the data is on the older structure | integration |
| FR-8 local stack stopped | `db:restore --target local` stops before the disk | integration |
| FR-8 backup from a newer repository | local `restore` names the migration, starts no reset | integration |
| FR-8 test data back | `db:restore` ends with that command and the note on cached pages; the reset itself after a restore, task 2.4 | integration, end-to-end |
| FR-9 three kinds of folders | `db:list` prints all three newest first with their state, closes the disk, exits 0; the real disk, task 6.1 (owner) | integration, end-to-end |
| FR-9 no backup yet | `db:list` without a disk creates none; with an empty one says the same; both exit 0 | integration |
| FR-9 wrong disk password | `db:list` exits 1 and does not say that there is no backup | integration |
| NFR-1 database error that quotes a row | `run-psql` passes `VERBOSITY=sqlstate` and drops everything but the code; the same check on every failing CLI step | integration |
| NFR-2 a folder with the disk's name | `backup-disk` takes the place from `hdiutil info` and ignores the folder | integration |
| NFR-2 a disk without encryption | `backup-disk` refuses it, open before or not, and leaves it as it was | integration |
| NFR-2 a picture name that leads out | `make-backup` starts no copy at all | integration |
| NFR-2 the disk opens but its place is not found | `backup-disk` says it is open, when macOS fails to answer and when it does not list the image | integration |
| NFR-2 the disk does not close | `backup-disk` tries again when macOS holds the disk for a moment, then fails with the closing hint, after a successful backup too | integration |
| NFR-4 local copy | `load-script` for local holds no second factor and no `banned_emails` block and replaces addresses; counted in the database, task 2.4 | unit, end-to-end |
| NFR-4 the local database refuses an account | `load-script` for local: the text for psql holds no address, phone or profile data of the backup; the server's log read after a refused row, task 2.4 | unit, end-to-end |
| NFR-4 Supabase adds a personal column | `load-script` for local leaves out a column it does not know | unit |
| NFR-4 the author works on the local copy | `load-script` for local keeps the Google account id; sign-in by hand, task 6.2 (owner) | unit, end-to-end |
| NFR-3 an old CLI | `restore` refuses another major version before the disk is opened | integration |
| FR-4 a changed data file | `parseDump` refuses a raw carriage return in a row | unit |
| NFR-3 repository as committed | a test reads `package.json` and the workflow files; `supabase-cli` gives `db reset` and `migration up` no target | integration |

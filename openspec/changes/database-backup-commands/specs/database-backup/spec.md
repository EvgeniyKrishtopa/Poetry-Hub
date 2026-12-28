# database-backup Specification Delta

## ADDED Requirements

### Requirement: A complete backup on the encrypted disk (FR-1)
`npm run db:backup` SHALL copy the linked hosted project's roles, structure, data and every file of the buckets
`author-photos` and `poem-illustrations` into a new folder of the encrypted disk, named by the owner's local date and
time. A manifest SHALL hold the time, the project's ref, the applied migrations, the row count of every table, and the
numbers of poems, authors and pictures. The command SHALL print the folder's name and the numbers, and change nothing in
the hosted project.

#### Scenario: The numbers match the site
- **GIVEN** a project with a draft profile that has no names, and an illustration left over from a deleted poem
- **WHEN** the backup is made
- **THEN** neither is counted: authors are the profiles with both names, pictures are those a profile or poem refers to, and
  both are in the backup all the same

#### Scenario: First run
- **GIVEN** no encrypted disk, and a linked hosted project
- **WHEN** the owner runs the command and chooses a disk password
- **THEN** the disk is created with AES-256, one dated folder holds the three dumps, the pictures and the manifest, the
  numbers are printed, and the disk is closed

#### Scenario: Next run
- **GIVEN** the disk with one backup
- **WHEN** the command runs again
- **THEN** a second folder appears and the first is unchanged

#### Scenario: Disk already open
- **GIVEN** the owner has opened the disk
- **WHEN** the command runs
- **THEN** the backup is made and the disk stays open

#### Scenario: Not linked
- **GIVEN** the CLI is linked to no project
- **WHEN** the command runs
- **THEN** it stops before opening the disk, exits non-zero and says how to link

#### Scenario: Docker is not running
- **GIVEN** Docker is stopped
- **WHEN** the command runs
- **THEN** it stops before opening the disk, exits non-zero and says to start Docker

### Requirement: An incomplete backup is never used (FR-2)
A backup SHALL get its final folder name only after every dump succeeded with content, the data holds the accounts,
profiles, poems and file list, and every picture on that list is in the folder with its recorded size. Until then its name
SHALL end in `.partial`. A restore SHALL accept only a finished folder with a readable manifest, and SHALL repeat these
checks, the row counts included, before it changes anything. The one exception is a lost picture of a damaged project (FR-5).

#### Scenario: A dump fails
- **GIVEN** the data dump fails halfway
- **WHEN** the command ends
- **THEN** it exits non-zero naming the step, the folder ends in `.partial`, and the disk is closed

#### Scenario: A picture is missing
- **GIVEN** the data lists eight illustrations and seven were copied, or one was copied with another size
- **WHEN** the check runs
- **THEN** the command exits non-zero naming the bucket and the path, and the folder stays `.partial`

#### Scenario: The data has no list of files
- **GIVEN** a data dump that succeeded but has no block for `storage.objects`
- **WHEN** the check runs
- **THEN** the command exits non-zero naming that table, and the folder stays `.partial`

#### Scenario: Empty bucket
- **GIVEN** a project with no author photo
- **WHEN** the command runs
- **THEN** the backup is complete, with zero photos in its numbers

#### Scenario: A backup damaged later
- **GIVEN** a complete backup from which one picture, or the end of the data file, was lost afterwards
- **WHEN** a restore names it
- **THEN** nothing is changed, and the command exits non-zero naming what is missing

#### Scenario: Restore named after an incomplete backup
- **GIVEN** a folder that ends in `.partial`, or one with no manifest
- **WHEN** a restore names it
- **THEN** nothing is changed, and the command exits non-zero listing the backups it can use

### Requirement: Target and backup are always named (FR-3)
`npm run db:restore` SHALL need `--target` with exactly `local` or `hosted`, and `--backup` with the name of one backup.
With either missing or unknown it SHALL change nothing, exit non-zero, and print the usage and the backups on the disk
with their dates, source projects and numbers. There SHALL be no default target and no way to name both.

#### Scenario: No arguments
- **GIVEN** a disk with two complete backups
- **WHEN** the owner runs `npm run db:restore`
- **THEN** both are listed, no database is changed, and the exit code is non-zero

#### Scenario: Unknown target
- **GIVEN** a complete backup
- **WHEN** the owner passes `--target production`
- **THEN** nothing is changed and the message names the two allowed values

### Requirement: A restore is all or nothing (FR-4)
A restore SHALL replace, inside one transaction with triggers off, the rows of every `public` table and of the `auth`
tables that belong to an account; on any error no row of that transaction SHALL stay, and no later step SHALL run. It
SHALL load accounts and their Google identities, for a hosted target also second factors, and no session, sign-in in
progress or token. It SHALL leave the `storage` and `supabase_functions` schemas alone. A local target has the
exceptions of NFR-4.

#### Scenario: Restored rows
- **GIVEN** a backup with 12 poems, and a target with 10 other poems
- **WHEN** the restore ends
- **THEN** the target holds exactly the 12 poems with their ids, dates, order and collections

#### Scenario: An error in the middle
- **GIVEN** a backup whose data has a row the target refuses
- **WHEN** the restore runs
- **THEN** it exits non-zero naming the table; a hosted project holds every row and picture it held before; the local
  database is empty, with a message on how to bring the test data back

#### Scenario: A closed session stays closed
- **GIVEN** a backup with a session that the admin or the reader ended later
- **WHEN** that backup is restored to the hosted project
- **THEN** the session does not work, and the reader can sign in with Google as before

#### Scenario: An unused link in an account row
- **GIVEN** a backup in which an account row holds a recovery or confirmation token
- **WHEN** it is restored to either target
- **THEN** that column is empty

#### Scenario: A changed data file (added by defect fix)
- **GIVEN** a data file in which a row ends in a raw carriage return, which a dump never writes
- **WHEN** a restore reads it
- **THEN** it calls the file damaged and stops before anything is changed

### Requirement: A hosted restore is guarded (FR-5)
Before it changes a hosted project, `db:restore` SHALL, in this order: compare the backup's migrations with the
project's; make a fresh backup of the project; print the ref, both dates and the numbers now and after; wait for the
owner to type the ref; ask for the database password without showing it. A failed step (a picture that cannot be copied
is only named), any other answer, or a password given more than 10 minutes after the fresh data dump began SHALL end the
command with nothing changed.

#### Scenario: Confirmed
- **GIVEN** matching migrations and a complete backup
- **WHEN** the owner types the ref and the password
- **THEN** a fresh backup exists, the project holds the data of the chosen backup, and the command reminds the owner to
  redeploy, because cached pages keep the old content

#### Scenario: Wrong password
- **GIVEN** the ref was typed correctly
- **WHEN** the database refuses the password
- **THEN** the command exits non-zero, says where to reset the password, and nothing in the project is changed

#### Scenario: Wrong ref typed
- **GIVEN** the summary is shown
- **WHEN** the owner types anything but the exact ref
- **THEN** nothing in the project is changed and the command exits non-zero

#### Scenario: Not a terminal
- **GIVEN** the input is a pipe or a file
- **WHEN** the command reaches the question
- **THEN** it exits non-zero with nothing changed

#### Scenario: The fresh backup fails
- **GIVEN** one of the three dumps of the fresh backup fails, is empty, or has no block for `public.poems`
- **WHEN** the command sees it
- **THEN** it stops before the question, with nothing changed

#### Scenario: The damaged project has lost a picture
- **GIVEN** the fresh backup has all three dumps, and a picture the project lists cannot be copied in its recorded size
- **WHEN** the summary is printed
- **THEN** it names the picture, the manifest of the fresh backup names it as lost, and the owner can go on by typing the ref

#### Scenario: Going back after a restore of a damaged project
- **GIVEN** a fresh backup whose manifest names a lost picture
- **WHEN** a restore names that backup
- **THEN** it is accepted, the list shows how many pictures it lacks, and any other missing picture still refuses it

#### Scenario: The local stack or the address is wrong
- **GIVEN** the local stack is stopped, or the saved database address belongs to another project or host
- **WHEN** a hosted restore starts
- **THEN** it stops before opening the disk and says what to run

#### Scenario: Too late before the question
- **GIVEN** copying the pictures took longer than the 10 minutes
- **WHEN** the command reaches the summary
- **THEN** it exits non-zero without asking for the ref, and says that nothing was changed and why

#### Scenario: Backup of another project
- **GIVEN** the chosen backup was made from a project other than the linked one
- **WHEN** the summary is printed
- **THEN** it says so and names both refs

#### Scenario: The connection drops at the end
- **GIVEN** the connection is lost before the database confirms the transaction
- **WHEN** the command ends
- **THEN** it exits non-zero, does not touch the pictures, and says that the result is unknown and that running the same
  command again is right in both cases

#### Scenario: Other migrations
- **GIVEN** the project has a migration the backup does not have, or the other way round
- **WHEN** the command compares them
- **THEN** it stops before the fresh backup and names the differing migrations

### Requirement: Pictures match the restored rows (FR-6)
After the rows, the command SHALL make the two buckets hold the pictures that the target's rows now name, with the same
path, type and cache time: remove the files that no row names, then upload the missing ones. A hosted restore SHALL
remove a file only when the fresh backup holds it. The command SHALL try every file, then exit non-zero naming each one
that failed; running it again SHALL finish the work.

#### Scenario: A listed picture whose file is lost
- **GIVEN** the project lists an illustration whose file is gone, and the chosen backup has the file
- **WHEN** the restore ends
- **THEN** the illustration is uploaded again, though the project listed it all along

#### Scenario: A newer picture that could not be saved
- **GIVEN** a picture that no restored row names, and that the fresh backup could not copy
- **WHEN** the restore ends
- **THEN** the file is left in place, and the command names it in a note

#### Scenario: Deleted picture comes back
- **GIVEN** a backup with an illustration that was deleted from the project later
- **WHEN** the restore ends
- **THEN** the poem's page shows the illustration

#### Scenario: Newer picture goes away
- **GIVEN** a picture uploaded after the backup
- **WHEN** the restore ends
- **THEN** the bucket does not hold it, and for a hosted restore the fresh backup does

#### Scenario: A file nobody refers to
- **GIVEN** a backup with an illustration left over from a deleted poem
- **WHEN** the restore ends
- **THEN** the bucket does not hold it, the restore succeeds, and the backup still has it

#### Scenario: An upload fails
- **GIVEN** one upload of eight is refused
- **WHEN** the command ends
- **THEN** the other seven are uploaded, it exits non-zero naming the bucket and the path, and a second run uploads the file

#### Scenario: A picture uploaded while the command works
- **GIVEN** a reader uploads a new photo after the fresh backup copied the pictures, before or after the rows are replaced
- **WHEN** the command cleans the bucket
- **THEN** the new photo stays, and the command names it in a note

#### Scenario: A row names a picture that the backup never had
- **GIVEN** a profile whose photo path has no file and no listing in the backup
- **WHEN** the restore ends
- **THEN** it succeeds and names the path in a note

### Requirement: The local database follows the hosted one (FR-7)
`npm run db:pull` SHALL say that the local data will be erased and wait for `yes`, then make a complete backup of the
hosted project and restore it into the local stack (FR-8). When it ends before the local data is touched, it SHALL say that
this data was not changed.

#### Scenario: Pull
- **GIVEN** a running local stack with the seeded data
- **WHEN** the owner runs the command and answers `yes`
- **THEN** the local site shows the hosted authors, poems, collections and pictures, and no seeded account is left

#### Scenario: Any other answer
- **GIVEN** the question is shown
- **WHEN** the owner answers anything but `yes`
- **THEN** no backup is made and the local data is unchanged

#### Scenario: The backup fails
- **GIVEN** the owner answered `yes`, and a dump fails or the backup disk is not opened
- **WHEN** the command ends
- **THEN** it exits non-zero, the local data is unchanged, and the command says so

#### Scenario: The checkout is older than the hosted project (added by defect fix)
- **GIVEN** the hosted project has a migration that this checkout does not have
- **WHEN** the owner answers `yes`
- **THEN** the command names the migration and exits non-zero before the disk is opened, with no backup made

#### Scenario: The local stack is stopped
- **GIVEN** the local stack is not running
- **WHEN** the command runs
- **THEN** it stops before the question and says to run `npx supabase start`

### Requirement: A local restore starts from an empty database (FR-8)
A local restore SHALL re-create the local database at the backup's last migration without the seed, load the data, and
then apply the repository's later migrations. It SHALL refuse a backup with a migration the repository does not have. It
SHALL ask nothing, because the target and the backup were typed, and SHALL say at the end that `npx supabase db reset`
brings the test data back and that a running local site shows old pages until it is started again.

#### Scenario: Older backup
- **GIVEN** a backup made before the repository's last migration
- **WHEN** it is restored locally
- **THEN** its data is loaded and the later migration is applied on top of it

#### Scenario: A later migration fails on real data
- **GIVEN** a later migration that the restored rows break
- **WHEN** the local restore reaches it
- **THEN** it exits non-zero naming the migration step, and says that the data is loaded on the older structure

#### Scenario: Local stack stopped
- **GIVEN** the local stack is not running
- **WHEN** `db:restore --target local` runs
- **THEN** it stops before opening the disk and says to run `npx supabase start`

#### Scenario: Backup from a newer repository
- **GIVEN** a backup with a migration that this checkout does not have
- **WHEN** a local restore names it
- **THEN** nothing is changed and the message names the migration

#### Scenario: Test data back
- **GIVEN** a local copy of the hosted data
- **WHEN** the owner runs `npx supabase db reset`
- **THEN** the seeded accounts and poems are back, and no hosted row is left

### Requirement: Every backup can be listed (FR-9)
`npm run db:list` SHALL open the encrypted disk, print every backup folder on it, newest first, and close the disk. A
complete backup SHALL show its name, date, source project, numbers and lost pictures if any. A folder that `db:restore`
does not accept SHALL be shown too, with the reason. The command SHALL read the manifests only, change nothing, and need no
Docker, no local stack and no network.

#### Scenario: Three kinds of folders
- **GIVEN** a disk with a complete backup, a `.partial` one, and the one made by hand on 2026-12-28, which has no manifest
- **WHEN** the owner runs `npm run db:list`
- **THEN** all three are printed, newest first; the second is marked as not finished, the third as made without a manifest and
  restored by hand only; the exit code is zero and the disk is closed

#### Scenario: No backup yet
- **GIVEN** no encrypted disk, or a disk with no backup
- **WHEN** the command runs
- **THEN** it says that there is no backup and names `npm run db:backup`, creates no disk, and exits zero

#### Scenario: Wrong disk password
- **GIVEN** the disk is closed
- **WHEN** macOS refuses the typed password
- **THEN** the command exits non-zero and says that the disk was not opened, not that there is no backup

### Requirement: Nothing secret is printed or passed (NFR-1)
The commands SHALL print no password, token, connection string, email address or row, and no raw error text of the CLI or
the database: an error SHALL name the step, the table or path if known, and the command to run by hand to see more. The
database password SHALL reach its process through the environment only, never as an argument and never in a file.

#### Scenario: Database error that quotes a row
- **GIVEN** the database refuses a row and its message quotes an email address
- **WHEN** the command reports the failure
- **THEN** the output holds neither the address nor the row

#### Scenario: Process list
- **GIVEN** a hosted restore is running
- **WHEN** the arguments of its processes are read
- **THEN** none holds the database password

### Requirement: Hosted data is written to known places only (NFR-2)
The commands SHALL write hosted data to the encrypted disk, the local stack and, by a hosted restore that the owner
confirmed, the linked project, and leave no copy elsewhere: Docker logs the output of the dump container and deletes that
log with the container. They SHALL write to the disk only at the place where macOS reports that very disk image open, and
only when it is encrypted.

#### Scenario: A folder with the disk's name
- **GIVEN** the disk image is closed and a plain folder `/Volumes/PoetryHubBackups` exists
- **WHEN** a backup runs
- **THEN** nothing is written into that folder

#### Scenario: A disk without encryption
- **GIVEN** the disk image was replaced by one that is not encrypted
- **WHEN** a command opens it
- **THEN** nothing is written to it, and the command exits non-zero saying why

#### Scenario: A picture name that leads out of the backup
- **GIVEN** the data lists a file whose name contains a `..` folder
- **WHEN** a backup runs
- **THEN** no picture is copied, and the command exits non-zero naming the file

#### Scenario: The disk opens but its place is not found
- **GIVEN** macOS opened the disk and does not report where
- **WHEN** the command ends
- **THEN** it exits non-zero saying that the disk is open and how to close it

#### Scenario: The disk does not close
- **GIVEN** another program holds a file of the disk open
- **WHEN** the command ends
- **THEN** it exits non-zero saying that the disk is still open and how to close it

### Requirement: The local copy opens nobody's account (NFR-4)
Of the `auth` schema a local restore SHALL load `users` and `identities` only. Before a row is sent to the database, it
SHALL replace every email address with `<user id>@example.test`, empty the profile data Google sent, and leave out phones,
passwords, tokens and every column that the command does not know. It SHALL leave `public.banned_emails` empty: a hash of
a replaced address matches nobody.

#### Scenario: Local copy
- **GIVEN** a backup with a reader who has a session, and the admin's second factor
- **WHEN** it is restored locally
- **THEN** the local database has no session, refresh token, one-time token or second factor, and no address outside
  `example.test`

#### Scenario: The local database refuses an account (added by defect fix)
- **GIVEN** a backup with an account row that the local database refuses
- **WHEN** it is restored locally
- **THEN** neither the terminal nor the database's own log holds an address from the backup

#### Scenario: Supabase adds a personal column (added by defect fix)
- **GIVEN** a backup whose account table has a column that the command does not know
- **WHEN** it is restored locally
- **THEN** the column is not loaded

#### Scenario: The author works on the local copy
- **GIVEN** a local copy, and Google sign-in set up for the local stack
- **WHEN** an author signs in locally with their own Google account
- **THEN** they land in their own restored profile, because the Google account id is kept

#### Scenario: Hosted copy
- **GIVEN** the same backup
- **WHEN** it is restored to the hosted project
- **THEN** addresses and second factors are the backup's own, so the admin's authenticator app keeps working

### Requirement: By hand only (NFR-3)
The four commands SHALL be npm scripts named `db:backup`, `db:restore`, `db:pull` and `db:list`, SHALL be referenced by no workflow,
and SHALL add no package. No script SHALL send local data to a hosted project, and only the hosted restore SHALL pass a
hosted target to a command that writes.

#### Scenario: Repository as committed
- **GIVEN** `package.json` and the workflow files
- **WHEN** they are read
- **THEN** the four scripts exist, no workflow runs them, and no `db:push` script exists

#### Scenario: An old CLI (added by defect fix)
- **GIVEN** an installed Supabase CLI older than version 3, whose storage commands go to the linked project by default
- **WHEN** a local restore starts
- **THEN** it exits non-zero before the disk is opened, and says to install the repository's version

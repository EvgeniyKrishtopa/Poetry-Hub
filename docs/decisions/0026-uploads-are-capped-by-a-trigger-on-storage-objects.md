# 0026. Uploads are capped, by a trigger on `storage.objects`

## Status

Accepted (owner, 2026-11-28)

Amends: 0009 (Decision 6 and its "uploads stay uncapped" consequence), 0010 (Context and its first Alternative,
where they say uploads stay uncapped)

## Context

An author can upload to their own folder straight through the Storage API, past the app and past the hosting
Firewall. Neither the number of objects nor their sum was bounded, so one account could fill the project's
storage.

The first design of `pre-deploy-security-hardening` put the cap in the two insert policies. Checked on the local
stack (2026-11-28), that cannot hold:

- Storage evaluates the policy in a trial insert as `authenticated`, which it rolls back. It writes the real row
  as `service_role`, in another transaction, so no lock taken by a policy lasts until the write.
- An upload through a signed upload URL checks no policy: it was checked when the URL was issued.

With a policy cap of 5: one by one, 5 were stored; a burst of 100 stored 46; 20 signed URLs issued while the
folder was empty stored 20.

## Decision

1. **Caps.** One image for the profile and one per poem, plus two spares: the incoming file of a replacement (the
   app uploads before it removes the old one) and a file whose removal failed. So `author-photos` holds at most 3
   objects per folder, `poem-illustrations` at most the author's poem count plus 2.
2. **An `after insert` trigger** on `storage.objects` for those two buckets takes a per-folder advisory lock,
   counts and raises `42501` above the cap (`20261128180000_upload_caps.sql`). It runs in the writing
   transaction whatever the role. `after`, so RLS has refused a stranger before the count, which then tells
   nothing about another author's folder.
3. **The owner insert policies do not change.** The trigger's function lives in `public` and no client role can
   execute it.
4. **Only the plain upload adds to the two buckets** (owner, 2026-11-28, after the group's review). An
   unfinished upload has no object row for the trigger to count while its bytes are already held: 10 half-sent
   resumable uploads put about 10 MB on disk with no object listed. A restrictive insert policy lets through only
   `storage.allow_only_operation('object.upload')`, the upload the app uses, so resumable uploads and signed
   upload URLs are refused at their start (checked on the local stack: nothing issued, nothing on disk). The S3
   protocol, whose multipart uploads are the same case, is off in `config.toml` and on the hosted project; its
   multipart path was not measured.

Concurrency result with the trigger (local stack, cap 3): one by one 3; bursts of 10, 30 and 100 stored 3; 20
pre-issued signed URLs stored 3; the refused uploads left no file on disk.

## Alternatives Considered

- **The cap in the insert policies** (the first design): leaks as measured above.
- **The policy cap, accepted as a bound against accidents only:** no bound against anyone doing it on purpose.
- **Caps of 5 photos and the poem count plus 20** (the first design's numbers): the owner wants one image per
  place; two spares are the least that keeps a replacement and one failed cleanup working.
- **Exactly one per place:** every replacement and every new illustrated poem would be refused.
- **A scheduled cleanup** needs a scheduler and a privileged key; **a server-only upload path** needs a secret key.

## Consequences

- The cap also binds `service_role` and uploads from the dashboard into these two buckets.
- Two failed cleanups fill an author's spares: their uploads then show the save failure until the owner deletes
  the leftover files in the dashboard. Removal failures are logged; nothing alerts.
- The trigger sits on a Supabase-managed table. Supabase supports that customisation, but only the first
  `supabase db push` confirms it on the hosted project, and a change in how Storage writes rows could affect it.
- Resumable or signed-URL uploads into these buckets need this policy changed first.
- The policy rests on Storage's operation names. A rename would refuse every upload (visible at once), and a
  new upload path is refused until it is allowed here.
- The measurement above of 20 signed URLs predates Decision 4: today no signed URL is issued.
- The cap bounds the number of objects, each at most 5 MiB by the bucket. Direct uploads are still not
  re-encoded (FR-10 covers the app's path).

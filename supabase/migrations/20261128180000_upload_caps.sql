-- pre-deploy-security-hardening, design D8 (FR-11): an author's Storage folder holds a bounded number of objects.
--
-- One image for the profile and one per poem, plus two spares: the incoming file of a replacement (the app
-- uploads before it removes the old one) and a file whose removal failed. So at most 3 author photos, and
-- illustrations up to the author's poem count plus 2.
--
-- A trigger, not the insert policy: Storage evaluates the policy in a trial insert it rolls back, writes the row
-- as `service_role` in another transaction, and checks no policy for a signed-URL upload. A trigger runs in the
-- writing transaction whatever the role. `after insert`: the row has passed RLS by then, so an upload into
-- another author's folder is refused by the policy and learns nothing about how full it is.
--
-- The trigger counts object rows, and an unfinished upload has none yet while its bytes are already held (a
-- resumable upload; an S3 multipart one, which is why the S3 protocol is off). So only the plain upload, the one
-- the app uses, may add to the two buckets: resumable uploads and signed upload URLs are refused at their start.
-- `restrictive`: it narrows the owner policies and grants nothing.
--
-- DOWN (forward-only in prod; to roll back, revert the app, then run):
--   drop policy if exists "image buckets take the plain upload only" on storage.objects;
--   drop trigger if exists cap_author_folder_objects on storage.objects;
--   drop function if exists public.cap_author_folder_objects();

create function public.cap_author_folder_objects()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  folder text := split_part(new.name, '/', 1);
  cap bigint;
  held bigint;
begin
  -- Uploads into one folder wait for each other, so each counts the ones committed before it.
  perform pg_advisory_xact_lock(hashtextextended('upload-cap:' || new.bucket_id || '/' || folder, 0));

  cap := case new.bucket_id
    when 'author-photos' then 3
    -- The folder is cast, not the column, so the poems index on `author_id` serves the count. A folder that is
    -- not a uuid (written by hand) owns no poem.
    else 2 + (
      select count(*) from public.poems p
      where p.author_id = case
        when folder ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then folder::uuid
      end
    )
  end;

  -- A `like` wildcard in a folder written by hand could only over-count; the upload policies allow a uuid only.
  select count(*) into held from storage.objects o
    where o.bucket_id = new.bucket_id and o.name like folder || '/%';

  -- The new row is already counted.
  if held > cap then
    raise exception 'author folder is full' using errcode = '42501';
  end if;
  return null;
end;
$$;

revoke execute on function public.cap_author_folder_objects() from public, anon, authenticated;

create trigger cap_author_folder_objects
  after insert on storage.objects
  for each row
  when (new.bucket_id in ('author-photos', 'poem-illustrations'))
  execute function public.cap_author_folder_objects();

create policy "image buckets take the plain upload only" on storage.objects
  as restrictive
  for insert to authenticated
  with check (
    bucket_id not in ('author-photos', 'poem-illustrations')
    or storage.allow_only_operation('object.upload')
  );

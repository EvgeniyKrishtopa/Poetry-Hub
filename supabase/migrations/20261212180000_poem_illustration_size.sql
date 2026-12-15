-- web-vitals-and-search-visibility, design D3 and D7 (FR-3, FR-6, NFR-3): a poem keeps the pixel size of its
-- illustration, so the page can hold the picture's box before the file arrives, and the time it was last saved,
-- for the sitemap.
--
-- Apply this BEFORE the app that reads the new columns. The running app keeps working against it: the two new
-- arguments of each write function default to null.
--
-- The write functions are dropped and recreated, not replaced: `create or replace` with a new parameter would
-- leave two overloads, and a call by the old argument names would then match both.
--
-- DOWN (forward-only in prod; to roll back, revert the app, then run):
--   drop function if exists public.create_my_poem(text, text, text, text, integer, integer);
--   drop function if exists public.update_my_poem(uuid, text, text, text, boolean, text, integer, integer);
--   then re-run the create_my_poem and update_my_poem statements of 20261113170000_admin_moderation.sql and, for
--   each, the revoke and grant of 20261028160000_poems.sql and 20261103130000_update_my_poem.sql (a dropped
--   function loses them), and:
--   alter table public.poems drop constraint if exists poems_illustration_size;
--   alter table public.poems drop column if exists illustration_width,
--     drop column if exists illustration_height, drop column if exists updated_at;

-- ---------- The columns ----------

alter table public.poems
  add column illustration_width integer,
  add column illustration_height integer,
  add column updated_at timestamptz not null default now();

-- A poem stored before this migration was last saved when it was created, as far as anyone knows.
update public.poems set updated_at = created_at;

-- Both or neither, and only next to a file. `is not null` is spelled out: a check passes on an unknown result, so
-- `between` alone would accept one side without the other. 50 000 000 is the upload's pixel cap, which no side
-- of an accepted image can pass.
alter table public.poems add constraint poems_illustration_size check (
  (illustration_width is null and illustration_height is null)
  or (
    illustration_path is not null
    and illustration_width is not null
    and illustration_height is not null
    and illustration_width between 1 and 50000000
    and illustration_height between 1 and 50000000
  )
);

grant select (illustration_width, illustration_height, updated_at) on public.poems to anon, authenticated;

-- ---------- Creating a poem ----------

drop function public.create_my_poem(text, text, text, text);

-- As in 20261113170000_admin_moderation.sql, plus the illustration's size.
create function public.create_my_poem(
  title text,
  text text,
  genre_id text,
  illustration_path text,
  illustration_width integer default null,
  illustration_height integer default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  profile uuid;
  create_status text;
  poem_id uuid;
begin
  perform public.assert_not_restricted();

  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  profile := public.my_author_profile_id();

  -- Two concurrent calls of one author wait for each other here, so both can't pass the limit as the last
  -- allowed one: the second counts the first's committed row. No profile means 'not-public' and no lock.
  if profile is not null then
    perform pg_advisory_xact_lock(hashtextextended(profile::text, 0));
  end if;

  create_status := public.poem_create_status(profile);
  if create_status <> 'allowed' then
    return jsonb_build_object('status', create_status);
  end if;

  insert into public.poems (author_id, title, text, genre_id, illustration_path, illustration_width, illustration_height)
  values (
    profile,
    create_my_poem.title,
    create_my_poem.text,
    create_my_poem.genre_id,
    create_my_poem.illustration_path,
    create_my_poem.illustration_width,
    create_my_poem.illustration_height
  )
  returning id into poem_id;

  return jsonb_build_object('status', 'created', 'id', poem_id);
end;
$$;

-- A new function is executable by everyone until revoked.
revoke execute on function public.create_my_poem(text, text, text, text, integer, integer) from public, anon;
grant execute on function public.create_my_poem(text, text, text, text, integer, integer) to authenticated;

-- ---------- Updating a poem ----------

drop function public.update_my_poem(uuid, text, text, text, boolean, text);

-- As in 20261113170000_admin_moderation.sql, plus the illustration's size, which follows the path (kept with it,
-- otherwise the passed pair), and the time of the save.
create function public.update_my_poem(
  poem_id uuid,
  title text,
  text text,
  genre_id text,
  keep_illustration boolean,
  illustration_path text,
  illustration_width integer default null,
  illustration_height integer default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  profile uuid;
  old_path text;
begin
  perform public.assert_not_restricted();

  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  if update_my_poem.keep_illustration is null then
    raise exception 'keep_illustration must be true or false' using errcode = '22004';
  end if;

  profile := public.my_author_profile_id();

  select p.illustration_path into old_path
  from public.poems p
  where p.id = update_my_poem.poem_id
    and p.author_id = profile
    and public.is_public_author_profile(profile)
  for update;

  if not found then
    return jsonb_build_object('status', 'not-found');
  end if;

  update public.poems p set
    title = update_my_poem.title,
    text = update_my_poem.text,
    genre_id = update_my_poem.genre_id,
    illustration_path = case
      when update_my_poem.keep_illustration then p.illustration_path
      else update_my_poem.illustration_path
    end,
    illustration_width = case
      when update_my_poem.keep_illustration then p.illustration_width
      else update_my_poem.illustration_width
    end,
    illustration_height = case
      when update_my_poem.keep_illustration then p.illustration_height
      else update_my_poem.illustration_height
    end,
    updated_at = now()
  where p.id = update_my_poem.poem_id;

  return jsonb_build_object(
    'status', 'updated',
    'author_id', profile,
    'replaced_path', case when update_my_poem.keep_illustration then null else old_path end
  );
end;
$$;

revoke execute on function public.update_my_poem(uuid, text, text, text, boolean, text, integer, integer) from public, anon;
grant execute on function public.update_my_poem(uuid, text, text, text, boolean, text, integer, integer) to authenticated;

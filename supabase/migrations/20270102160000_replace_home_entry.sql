-- Replacing a chosen home entry in one step (collapsible-collections-and-polish FR-8, design D9).
--
-- admin_replace_home_entry puts a new poem or author in the place of a chosen one. It changes nothing that exists,
-- so an old app against this database keeps working. Push it before the app: until then only the replacement
-- fails, with the app's "could not save" text.
--
-- The function is guarded like its neighbours in 20261121140000_home_featured.sql: security definer, empty
-- search_path, assert_admin() first, executable by authenticated only, the list's advisory lock before any read.
-- An argument outside the contract (a kind other than `poem` and `author`, a missing id) is refused with 22023.
--
-- Answers are jsonb with a status, checked in this order: not-found (the new poem or author does not exist or is
-- not public), already-in-list (the new one is chosen already), then replaced or stale (the entry to replace is no
-- longer in the list). A call that does not answer `replaced` writes nothing.
--
-- The write is one update of the old entry's row, so its position stays, the others don't move, and the list never
-- holds 3 or 5 entries. `stale` is that update's row count of 0 and not a check before it, because deleting a poem
-- or a profile takes its entry out by cascade without the list's lock. The function does not ask for a full list:
-- the admin picked an entry, and it is still there.
--
-- Down migration (documented, never auto-run; revert the app first; no data changes):
--   drop function if exists public.admin_replace_home_entry(text, uuid, uuid);

create function public.admin_replace_home_entry(kind text, id uuid, replaced_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  replaced_count integer;
begin
  perform public.assert_admin();

  if admin_replace_home_entry.kind is null
    or admin_replace_home_entry.kind not in ('poem', 'author')
    or admin_replace_home_entry.id is null
    or admin_replace_home_entry.replaced_id is null
  then
    raise exception 'invalid home entry replacement' using errcode = '22023';
  end if;

  if admin_replace_home_entry.kind = 'poem' then
    perform pg_advisory_xact_lock(hashtextextended('home_featured_poems', 0));

    if not exists (
      select 1 from public.poems p
      where p.id = admin_replace_home_entry.id and public.is_public_author_profile(p.author_id)
    ) then
      return jsonb_build_object('status', 'not-found');
    end if;

    if exists (select 1 from public.home_featured_poems fp where fp.poem_id = admin_replace_home_entry.id) then
      return jsonb_build_object('status', 'already-in-list');
    end if;

    update public.home_featured_poems fp
    set poem_id = admin_replace_home_entry.id, created_at = now()
    where fp.poem_id = admin_replace_home_entry.replaced_id;
    get diagnostics replaced_count = row_count;
  else
    perform pg_advisory_xact_lock(hashtextextended('home_featured_authors', 0));

    if not public.is_public_author_profile(admin_replace_home_entry.id) then
      return jsonb_build_object('status', 'not-found');
    end if;

    if exists (select 1 from public.home_featured_authors fa where fa.author_id = admin_replace_home_entry.id) then
      return jsonb_build_object('status', 'already-in-list');
    end if;

    update public.home_featured_authors fa
    set author_id = admin_replace_home_entry.id, created_at = now()
    where fa.author_id = admin_replace_home_entry.replaced_id;
    get diagnostics replaced_count = row_count;
  end if;

  if replaced_count = 0 then
    return jsonb_build_object('status', 'stale');
  end if;

  return jsonb_build_object('status', 'replaced');
end;
$$;

-- Supabase's default privileges grant anon on create, so the revoke is stated.
revoke execute on function public.admin_replace_home_entry(text, uuid, uuid) from public, anon;
grant execute on function public.admin_replace_home_entry(text, uuid, uuid) to authenticated;

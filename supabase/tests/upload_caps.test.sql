-- The per-author object caps of the two upload buckets (pre-deploy-security-hardening, design D8).
-- implements FR-11, NFR-4 of pre-deploy-security-hardening
-- Parallel uploads and signed URLs need real concurrent requests: they were measured on the local stack
-- (task 6.5, ADR 0026).
-- Run against the local stack: npx supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(20);

-- Storage names the operation of each request; the upload policies take only the plain one.
select set_config('storage.operation', 'storage.object.upload', true);

delete from public.author_profiles;

-- A and B each own a public profile; D is restricted.
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'a@example.test'),
  ('22222222-2222-4222-8222-222222222222', 'b@example.test'),
  ('44444444-4444-4444-8444-444444444444', 'd@example.test');

insert into public.author_profiles (id, user_id, first_name, last_name) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'Anna', 'Akhmatova'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222', 'Boris', 'Pasternak'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '44444444-4444-4444-8444-444444444444', 'Daniil', 'Kharms');

insert into public.account_restrictions (user_id, kind, created_by) values
  ('44444444-4444-4444-8444-444444444444', 'blocked', '11111111-1111-4111-8111-111111111111');

-- A: two photos (one below the cap of 3), one poem and two illustrations (one below the cap of 1 + 2).
-- B: a photo folder at the cap.
insert into public.poems (author_id, title, text) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Poem', 'Text');

insert into storage.objects (bucket_id, name)
select 'author-photos', folder || '/' || gen_random_uuid() || '.png'
from (values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 2), ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 3)) f (folder, held),
  generate_series(1, f.held);

insert into storage.objects (bucket_id, name)
select 'poem-illustrations', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/' || gen_random_uuid() || '.png'
from generate_series(1, 2);

select ok(
  (select r.rolbypassrls from pg_proc p join pg_roles r on r.oid = p.proowner
    where p.oid = 'public.cap_author_folder_objects()'::regprocedure),
  'the function''s owner bypasses RLS, so the count does not depend on what the writer may read'
);

select ok(
  (select p.prosecdef and 'search_path=""' = any (p.proconfig) from pg_proc p
    where p.oid = 'public.cap_author_folder_objects()'::regprocedure),
  'the function is security definer with an empty search_path'
);

select ok(
  not has_function_privilege('anon', 'public.cap_author_folder_objects()', 'execute')
    and not has_function_privilege('authenticated', 'public.cap_author_folder_objects()', 'execute'),
  'no client role can call the function'
);

-- ---------- signed in as A ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('author-photos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/00000000-0000-4000-8000-000000000001.png')$$,
  'the third photo is accepted'
);

-- One session cannot race itself, so the lock that makes the cap strict is looked up instead. A bigint advisory
-- key is split across classid (high half) and objid (low half).
select ok(
  exists (
    select 1 from pg_locks l, hashtextextended('upload-cap:author-photos/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 0) k
    where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.granted
      and l.classid::bigint = (k >> 32) & 4294967295 and l.objid::bigint = k & 4294967295
  ),
  'the writing transaction holds the folder''s advisory lock'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('author-photos', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/00000000-0000-4000-8000-000000000002.png')$$,
  '42501', 'author folder is full',
  'the fourth photo is refused'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/00000000-0000-4000-8000-000000000001.png')$$,
  'the illustration that reaches poems + 2 is accepted'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/00000000-0000-4000-8000-000000000002.png')$$,
  '42501', 'author folder is full',
  'one past poems + 2 is refused'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('author-photos', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000001.png')$$,
  '42501', 'new row violates row-level security policy for table "objects"',
  'another author''s full folder is refused by the policy, not by the cap'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000001.png')$$,
  '42501', 'new row violates row-level security policy for table "objects"',
  'another author''s folder with room is refused the same way'
);

-- ---------- every other way of adding an object ----------
-- B has no illustrations, so room is not what refuses these.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

select set_config('storage.operation', 'storage.tus.upload.create', true);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000003.png')$$,
  '42501', null,
  'a resumable upload is refused at its start'
);

select set_config('storage.operation', 'storage.object.sign_upload_url', true);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000003.png')$$,
  '42501', null,
  'a signed upload URL is not issued'
);

select set_config('storage.operation', '', true);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000003.png')$$,
  '42501', null,
  'a request that names no operation is refused'
);

select set_config('storage.operation', 'storage.object.upload', true);
select lives_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000003.png')$$,
  'the same author''s plain upload is accepted'
);

-- ---------- signed in as D, restricted, with an empty folder ----------
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('author-photos', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/00000000-0000-4000-8000-000000000001.png')$$,
  '42501', null,
  'a restricted account is still refused a photo with room to spare'
);

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/00000000-0000-4000-8000-000000000001.png')$$,
  '42501', null,
  'a restricted account is still refused an illustration with room to spare'
);

-- ---------- the role Storage writes the real row with ----------
set local role service_role;

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('author-photos', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/00000000-0000-4000-8000-000000000001.png')$$,
  '42501', 'author folder is full',
  'the cap binds service_role, which no policy does'
);

-- B has no poems and holds one illustration.
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    select 'poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/' || gen_random_uuid() || '.png'
    from generate_series(1, 2)$$,
  '42501', 'author folder is full',
  'an author with no poems holds at most two illustrations, in one statement too'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    select 'poem-illustrations', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/' || gen_random_uuid() || '.png'
    from generate_series(1, 1)$$,
  'and may hold two'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('poem-illustrations', 'not-a-uuid/00000000-0000-4000-8000-000000000001.png')$$,
  'a folder that is no author''s is counted as having no poems, not refused with a cast error'
);

reset role;

select * from finish();
rollback;

-- The stored size of a poem's illustration and the time of its last save (web-vitals-and-search-visibility,
-- design D3, D7): the check, both write functions, their grants, and the column grants.
-- implements FR-3, FR-6 and NFR-3 of web-vitals-and-search-visibility
-- Run against the local stack: npx supabase test db
begin;

create extension if not exists pgtap with schema extensions;

select plan(24);

delete from public.poems;
delete from public.author_profiles;

-- One public author. now() is fixed for the whole transaction, so the fixtures are dated in the past and any
-- save made here reads back as now().
insert into auth.users (id, email) values ('22222222-2222-4222-8222-222222222222', 'b@example.test');

insert into public.author_profiles (id, user_id, first_name, last_name) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222', 'Boris', 'Pasternak');

insert into public.poems (id, author_id, title, text, created_at, updated_at) values
  ('b0000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Old', 'An old poem',
   now() - interval '2 days', now() - interval '2 days');

-- ---------- The check ----------

select throws_ok(
  $$update public.poems set illustration_width = 800, illustration_height = 600$$,
  '23514', null,
  'a size without an illustration is rejected'
);

update public.poems set illustration_path =
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/11111111-aaaa-4aaa-8aaa-111111111111.png';

select throws_ok(
  $$update public.poems set illustration_width = 800$$,
  '23514', null,
  'a width without a height is rejected'
);

select throws_ok(
  $$update public.poems set illustration_height = 600$$,
  '23514', null,
  'a height without a width is rejected'
);

select throws_ok(
  $$update public.poems set illustration_width = 0, illustration_height = 600$$,
  '23514', null,
  'a zero side is rejected'
);

select throws_ok(
  $$update public.poems set illustration_width = 800, illustration_height = 50000001$$,
  '23514', null,
  'a side over the pixel cap is rejected'
);

select lives_ok(
  $$update public.poems set illustration_width = 1, illustration_height = 50000000$$,
  'the bounds themselves are accepted'
);

update public.poems set illustration_path = null, illustration_width = null, illustration_height = null;

-- ---------- The grants ----------

select is(
  has_function_privilege('anon', 'public.create_my_poem(text, text, text, text, integer, integer)', 'execute'),
  false,
  'anon cannot execute create_my_poem()'
);

select is(
  has_function_privilege('anon', 'public.update_my_poem(uuid, text, text, text, boolean, text, integer, integer)', 'execute'),
  false,
  'anon cannot execute update_my_poem()'
);

select is(
  (select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname in ('create_my_poem', 'update_my_poem')),
  2,
  'each write function has one signature: no overload is left behind'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select lives_ok(
  $$select illustration_width, illustration_height, updated_at from public.poems$$,
  'anon reads the size and the change time'
);

-- ---------- The signed-in author ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

select throws_ok(
  $$update public.poems set updated_at = now()$$,
  '42501', null,
  'an author cannot write the change time directly'
);

-- The app running before the release passes neither side (NFR-3).
select is(
  public.create_my_poem(
    'Old app', 'X', null, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/22222222-aaaa-4aaa-8aaa-222222222222.png'
  )->>'status',
  'created',
  'a create without the size arguments succeeds'
);

select results_eq(
  $$select illustration_width, illustration_height, updated_at = now() from public.poems where title = 'Old app'$$,
  $$values (null::integer, null::integer, true)$$,
  'and stores no size, with the creation time as the change time'
);

select is(
  public.create_my_poem(
    'New app', 'X', null, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/33333333-aaaa-4aaa-8aaa-333333333333.jpg', 800, 1200
  )->>'status',
  'created',
  'a create with a size succeeds'
);

select results_eq(
  $$select illustration_width, illustration_height from public.poems where title = 'New app'$$,
  $$values (800, 1200)$$,
  'and stores it'
);

-- Keep ignores the passed pair, as it ignores the passed path.
select public.update_my_poem(
  (select id from public.poems where title = 'New app'), 'New app', 'Edited', null, true, null, 10, 20
);

select results_eq(
  $$select illustration_width, illustration_height from public.poems where title = 'New app'$$,
  $$values (800, 1200)$$,
  'keeping the illustration keeps its size'
);

select public.update_my_poem(
  (select id from public.poems where title = 'New app'), 'New app', 'Edited', null,
  false, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/44444444-aaaa-4aaa-8aaa-444444444444.jpg', 640, 480
);

select results_eq(
  $$select illustration_width, illustration_height from public.poems where title = 'New app'$$,
  $$values (640, 480)$$,
  'replacing the illustration stores the new size'
);

select public.update_my_poem(
  (select id from public.poems where title = 'New app'), 'New app', 'Edited', null, false, null
);

select results_eq(
  $$select illustration_path, illustration_width, illustration_height from public.poems where title = 'New app'$$,
  $$values (null::text, null::integer, null::integer)$$,
  'removing the illustration clears its size'
);

-- An update by the running app: six arguments (NFR-3).
select is(
  public.update_my_poem('b0000000-0000-4000-8000-000000000001', 'Old', 'Saved again', null, true, null)->>'status',
  'updated',
  'an update without the size arguments succeeds'
);

select results_eq(
  $$select illustration_width, updated_at = now(), created_at = now() - interval '2 days'
    from public.poems where id = 'b0000000-0000-4000-8000-000000000001'$$,
  $$values (null::integer, true, true)$$,
  'saving moves the change time and keeps the creation time'
);

-- ---------- What is not a change of the poem (design D7) ----------
reset role;
update public.poems set updated_at = now() - interval '1 day';
set local role authenticated;

select is(
  public.create_my_collection('Сборник', null)->>'status',
  'created',
  'a collection to move a poem into'
);

select public.move_my_poem(
  'b0000000-0000-4000-8000-000000000001', null,
  (select id from public.collections where title = 'Сборник'), 0
);

select results_eq(
  $$select collection_id is not null, updated_at = now() - interval '1 day'
    from public.poems where id = 'b0000000-0000-4000-8000-000000000001'$$,
  $$values (true, true)$$,
  'moving a poem into a collection does not change its change time'
);

-- The other branch of move_my_poem(): the same list at both ends. Two free poems are left.
select is(
  public.move_my_poem((select id from public.poems where title = 'New app'), null, null, 1)->>'status',
  'moved',
  'a free poem is reordered'
);

select is(
  (select count(*)::int from public.poems where collection_id is null and updated_at <> now() - interval '1 day'),
  0,
  'reordering does not change any change time'
);

select * from finish();
rollback;

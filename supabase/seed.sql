-- Local test data (refine-author-page-and-contact, design D5). Loaded by `npx supabase db reset` after the
-- migrations ([db.seed] in config.toml). A plain `db push --remote=<ref>` doesn't run it, but `db push --remote=<ref> --include-seed`,
-- `supabase bootstrap`, and Supabase Branching preview branches do: never use those against a hosted
-- project while this file holds sign-in accounts (docs/environment.md). Never run `db reset` against a hosted
-- database either (`--remote`, `--linked`, `--db-url`): it wipes the accounts first, so the guard below cannot see them.
--
-- LOCAL ONLY. Every reader below signs in with the same placeholder password: local-seed-password
-- It is a throwaway value for the local stack, not a secret; never reuse it or seed a hosted project.
--
-- Six readers with confirmed .test emails: author1..author5 own public profiles, draft-author owns a
-- profile with no names (not public, absent from /authors). Keep one reader per line in the shape
-- ('<email>', '<user id>', '<profile id>', ...): src/features/poems/tests/dal/seed-poem-counts.test.ts
-- reads it.
--
-- Poems (add-poem-creation FR-14, design D12): authorN gets the first N - 1 of the four poems below, in
-- their order (author1 none, author5 all four), with no genre and no illustration, created at noon UTC on
-- each poem's publication date, so pages and recorded scenarios keep the same counts, dates, and order.
-- Poem ids are fixed, 30000000-0000-4000-8000-0000000000NM for authorN's poem M, so a scenario can open
-- a poem by URL after every reset. The seed inserts directly, bypassing create_my_poem() and its limit.
--
-- The seed runs as the database owner: RLS and the column grants don't apply. No about_align value is
-- written, so the seed works before and after the migration that drops that column.
--
-- The guard below stops the seed on a database that holds a real account. The explicit transaction keeps a
-- runner that goes on past an error (plain psql) from running the inserts after the guard fails.

begin;

do $$
begin
  if exists (select 1 from auth.users where lower(coalesce(email, '')) not like '%@example.test') then
    raise exception 'seed refused: auth.users holds an account outside example.test';
  end if;
end
$$;

create temporary table seed_readers (
  email      text primary key,
  user_id    uuid not null,
  profile_id uuid not null,
  first_name text,
  last_name  text,
  about      text
);

insert into seed_readers (email, user_id, profile_id, first_name, last_name, about) values
  ('author1@example.test', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Мария', 'Светлова', E'## О себе\n\nПишу короткие стихи о городе.\n\n- верлибр\n- хокку'),
  ('author2@example.test', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Илья', 'Озёров', E'## Поэт\n\nЖиву у реки и пишу о ней.\n\n- пейзажная лирика\n- сонеты'),
  ('author3@example.test', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'Анна', 'Белозёрская', E'## Немного обо мне\n\nСобираю строчки в дороге.\n\n- путевые заметки\n- баллады'),
  ('author4@example.test', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'Пётр', 'Ласточкин', E'## Кто я\n\nПишу для детей и взрослых.\n\n- басни\n- считалки\n- колыбельные'),
  ('author5@example.test', '20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'Ольга', 'Северина', E'## Поэтесса\n\nЛюблю зиму и длинные ночи.\n\n- элегии\n- романсы'),
  ('draft-author@example.test', '20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', null, null, null);

-- GoTrue reads the token columns as strings and fails sign-in on NULL, so they get empty strings.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', r.user_id, 'authenticated', 'authenticated', r.email,
  extensions.crypt('local-seed-password', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
  '', '', '', ''
from seed_readers r;

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select
  r.user_id::text, r.user_id,
  jsonb_build_object('sub', r.user_id::text, 'email', r.email, 'email_verified', true),
  'email', now(), now(), now()
from seed_readers r;

insert into public.author_profiles (id, user_id, first_name, last_name, about)
select r.profile_id, r.user_id, r.first_name, r.last_name, r.about
from seed_readers r;

-- The four poems, in the order authors receive them.
create temporary table seed_poems (
  position     integer primary key,
  title        text not null,
  text         text not null,
  published_on date not null
);

insert into seed_poems (position, title, text, published_on) values
  (1, 'Осенний сад', $$Листва ложится на дорожки,
Шуршит под шагом тишина,
И капли светятся, как брошки,
На тёмной ветке у окна.

Ещё тепло, но день короче,
И пахнет яблоком в траве,
И сад молчит, и между прочим
Хранит всё лето в голове.$$, '2026-03-12'),
  (2, 'Ночной вокзал', $$Табло мигает жёлтыми словами,
Последний поезд медлит у перрона,
И проводник с потёртыми флажками
Глядит на нас устало и бессонно.

Здесь каждый ждёт кого-то или что-то,
Сжимая в пальцах тёплые билеты,
И пахнет кофе, рельсами, работой,
И город спит, не зная про всё это.

Гудок. Вагон качнулся, свет поплыл,
Состав ушёл в густую темноту,
А я стою, как будто что-то забыл.$$, '2026-07-01'),
  (3, 'Зимний мост', $$Над речкой мост, и снег лежит на перилах,
Следы прохожих тают до утра.
Я помню, как мы здесь когда-то были
И как смеялись, глядя в холода.

Теперь вода под коркой ледяною
Течёт без нас, неслышно и светло,
И только ветер говорит со мною
О том, что было и уже прошло.$$, '2026-01-20'),
  (4, 'Утренний двор', $$Дворник метёт асфальт
широкими спокойными движениями,
как будто пишет письмо
всему переулку.

Голуби читают его первыми.
Потом соседка с собакой,
потом мальчик с рюкзаком,
опаздывающий в школу.

К полудню письмо исчезнет,
но двор весь день
будет помнить,
что с ним говорили.$$, '2026-09-05');

-- Who gets which poem, one per line in the shape ('<poem id>', '<email>', <position>):
-- src/features/poems/tests/dal/seed-poems.test.ts reads it.
create temporary table seed_author_poems (
  poem_id  uuid primary key,
  email    text not null,
  position integer not null
);

insert into seed_author_poems (poem_id, email, position) values
  ('30000000-0000-4000-8000-000000000021', 'author2@example.test', 1),
  ('30000000-0000-4000-8000-000000000031', 'author3@example.test', 1),
  ('30000000-0000-4000-8000-000000000032', 'author3@example.test', 2),
  ('30000000-0000-4000-8000-000000000041', 'author4@example.test', 1),
  ('30000000-0000-4000-8000-000000000042', 'author4@example.test', 2),
  ('30000000-0000-4000-8000-000000000043', 'author4@example.test', 3),
  ('30000000-0000-4000-8000-000000000051', 'author5@example.test', 1),
  ('30000000-0000-4000-8000-000000000052', 'author5@example.test', 2),
  ('30000000-0000-4000-8000-000000000053', 'author5@example.test', 3),
  ('30000000-0000-4000-8000-000000000054', 'author5@example.test', 4);

insert into public.poems (id, author_id, title, text, created_at)
select
  ap.poem_id,
  r.profile_id,
  p.title,
  p.text,
  (p.published_on + time '12:00') at time zone 'UTC'
from seed_author_poems ap
join seed_readers r on r.email = ap.email
join seed_poems p on p.position = ap.position;

-- The one admin for the recorded moderation scenarios (admin-moderation). It owns no public profile, so no
-- scenario that reads the public authors changes. Never seed an admin on a hosted project (docs/environment.md).
insert into public.admins (user_id)
select user_id from seed_readers where email = 'draft-author@example.test';

-- The seeded admin's second factor, already verified, so the recorded scenarios can pass `/admin/verify`
-- (tests/web-qa-scenarios/support/totp.ts computes the codes from the same secret). The secret is public: it works
-- on the local stack only, and the seed refuses a database with real accounts. To check enrolment by hand, delete
-- this row (docs/environment.md).
-- `friendly_name` must be a string: Auth fails every sign-in of a user whose factor holds NULL there.
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at)
select
  '40000000-0000-4000-8000-000000000001', user_id, '', 'totp', 'verified', 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
  now(), now()
from seed_readers where email = 'draft-author@example.test';

drop table seed_author_poems;
drop table seed_poems;
drop table seed_readers;

commit;

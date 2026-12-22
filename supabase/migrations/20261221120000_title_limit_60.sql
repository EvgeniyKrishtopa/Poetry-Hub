-- Poem and collection titles: at most 60 characters instead of 80 (long-title-overflow, design D4).
-- The app's constants must stay in step: TITLE_MAX_LENGTH and COLLECTION_TITLE_MAX_LENGTH.
--
-- Longer stored titles are cut and the tail is lost (owner decision 2026-12-21). On a project that
-- already holds poems, dump it first and deploy the app together with this migration.
--
-- Rollback: a new migration restoring the 80 checks; cut titles come back only from a dump.
--
-- Blank means what the app's trim() removes: the explicit class of 20261028160000_poems.sql. The title is
-- trimmed, cut to 60 code points, then trimmed at the end again, so a cut never leaves a trailing blank.

update public.poems
set title = regexp_replace(
      left(regexp_replace(title, E'^[\t\n\u000B\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+', ''), 60),
      E'[\t\n\u000B\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$', ''
    ),
    -- What search engines are shown for the poem changed.
    updated_at = now()
where char_length(title) > 60;

update public.collections
set title = regexp_replace(
      left(regexp_replace(title, E'^[\t\n\u000B\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+', ''), 60),
      E'[\t\n\u000B\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$', ''
    )
where char_length(title) > 60;

alter table public.poems
  drop constraint poems_title_check,
  add constraint poems_title_check check (char_length(title) <= 60 and title !~ E'^[\t\n\u000B\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]*$');

alter table public.collections
  drop constraint collections_title_check,
  add constraint collections_title_check check (char_length(title) <= 60 and title !~ E'^[\t\n\u000B\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]*$');

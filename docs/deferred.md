# Deferred items

Spec points that a finished task group did **not** fully deliver: blocked, skipped by decision, or no longer relevant. Each one is recorded here so it outlives `openspec archive`, which moves the change folder and its `tasks.md` out of sight.

## When to add an entry

At the end of every task group, before the group's commit, add an entry for each task or acceptance criterion that ends the group in one of these states:

- **blocked**: still carries `<!-- blocked: … -->` in `tasks.md`.
- **skipped**: checked, but part of its verification was waived by a user decision.
- **obsolete**: no longer relevant because the requirement changed or the approach was replaced.

The task line stays in `tasks.md`. `opsx-apply-git` reads its checkbox and `blocked` marker to pick the next run and to decide when to archive, so only a short pointer is added to the line: `<!-- deferred: docs/deferred.md -->`. The reasoning lives here, not in the comment.

## How to resolve an entry

When a later change delivers the point, or the risk is formally accepted, set **Status** to `resolved` and name the change or decision that closed it. Resolved entries stay in the file as history and are not deleted.

## Entry format

```md
### <change-slug> · <task id> — <short title>

- **State:** blocked | skipped | obsolete
- **Requirement:** <FR-/NFR- ids>
- **What is missing:** <the part not verified or delivered>
- **Why:** <reason>
- **Verified instead:** <what was checked, or "nothing">
- **Decision:** <who, date>
- **Status:** open | resolved (<change or decision>)
```

---

## bump-cross-spawn

A chore run with no OpenSpec change.

### bump-cross-spawn — temporary `cross-spawn` override

- **State:** skipped
- **Requirement:** none (`GHSA-ghv9-86vm-4v8m`)
- **What is missing:** a `cross-spawn` version that `@fission-ai/openspec` itself declares. The `overrides` entry in `package.json` forces `^7.1.2`.
- **Why:** `@fission-ai/openspec` pins `cross-spawn` 7.0.6 exactly, which the advisory covers.
- **Verified instead:** the dependency audit and all project checks pass; `openspec --version` and `openspec list` run.
- **Decision:** owner, 2026-12-01.
- **Status:** open. To close it: once `@fission-ai/openspec` allows `cross-spawn` 7.1.0 or later, upgrade it, remove the override and set this entry to `resolved`. As of 2026-12-16 the 1.x line (1.17.0) still pins 7.0.6; 2.4.1 declares 7.1.2, so moving to openspec 2 closes it. That move is done with a harness plugin update, not in this project: since 2026-12-18 `@fission-ai/openspec` is held to its current major in `.ncurc.cjs` (change `upgrade-cli-majors` dropped its OpenSpec group), so this entry stays open until then.

## add-contentful-home-greeting

Archived at `openspec/changes/archive/2026-09-29-add-contentful-home-greeting/`.

### add-contentful-home-greeting · 9.5 — live publish → fresh title

- **State:** skipped
- **Requirement:** FR-9, NFR-2
- **What is missing:** a live check that after publishing in Contentful and POSTing `/api/revalidate`, the very next load of `/` shows the new title.
- **Why:** after the user published an edited title, the Contentful Delivery API still served the old entry (`publishedAt` 2026-09-28, `publishedVersion` 10), so the fresh title could not be observed.
- **Verified instead:** production server: correct secret → 200 `{"revalidated":true}`; wrong or missing secret → 401; `GET` → 405; secret unset → 503 plus a server log line. Unit tests assert `revalidateTag("contentful", { expire: 0 })` is called only on a valid secret.
- **Decision:** user, 2026-09-29: skip the live step.
- **Status:** open. The real webhook is set up (first deploy, 2026-12-28): Contentful's Activity log shows HTTP 200 for a publish, and an edited text reached `/`, but that load followed the page's own refresh, not the webhook. To close it: publish an edited title and confirm that the very next load of `/` shows it.

## add-ci-pipeline

### add-ci-pipeline · 4.2 — TypeScript 7 upgrade held

- **State:** skipped
- **Requirement:** FR-8
- **What is missing:** the upgrade to the latest `typescript` major (7.x). `deps-outdated` passes only because `.ncurc.cjs` holds `typescript` to major 5.
- **Why:** `typescript-eslint` (pulled in by `eslint-config-next/typescript`) declares `typescript >=4.8.4 <6.1.0` as of 2026-09-29 (unchanged on 2026-09-30, `typescript-eslint@8.71.0`). 6.0.x would fit, but the user chose to stay on 5 rather than take a partial step.
- **Verified instead:** `npm view typescript-eslint peerDependencies`; `npm run deps:outdated` exits 0 with the hold in place.
- **Decision:** user, 2026-09-29 (design.md D8).
- **Status:** open. Retry path (D8): once `npm view typescript-eslint peerDependencies` allows TS 7, delete the `typescript` hold line in `.ncurc.cjs`; `deps-outdated` then goes red and the upgrade happens as its own change. Never `--force`, `--legacy-peer-deps`, or an `.npmrc` override.

### add-ci-pipeline · 4.2 — ESLint 10 upgrade held

- **State:** skipped
- **Requirement:** FR-8
- **What is missing:** the upgrade to the latest `eslint` major (10.x). `deps-outdated` passes only because `.ncurc.cjs` holds `eslint` to major 9.
- **Why:** `eslint-plugin-react@7.37.5`, `eslint-plugin-import@2.32.0`, and `eslint-plugin-jsx-a11y@6.10.2` (pulled in by `eslint-config-next`) declare ESLint 9 at most as of 2026-09-29 (unchanged on 2026-09-30; all three are still their latest releases).
- **Verified instead:** `npm view <plugin> peerDependencies` for each plugin; `npm run deps:outdated` exits 0 with the hold in place.
- **Decision:** user, 2026-09-29 (design.md D8).
- **Status:** open. Retry path (D8): once all three plugins' `peerDependencies` allow ESLint 10, delete the `eslint` hold line in `.ncurc.cjs`; `deps-outdated` then goes red and the upgrade happens as its own change. Never `--force`, `--legacy-peer-deps`, or an `.npmrc` override.

### add-ci-pipeline · 8.1 — first scheduled deps-outdated run

- **State:** resolved (2026-10-05)
- **Requirement:** FR-8, NFR-5
- **What was missing:** proof that the weekly cron actually fires, meaning a `deps-outdated` run with event `schedule` in the Actions tab.
- **Why:** the first possible cron run is Monday 2026-10-05 06:00 UTC. The user chose (spec-clarify, 2026-09-30) to wait for a real `schedule`-event run rather than accept the workflow's registration as proof.
- **Verified instead:** the workflow file is on `main` and the workflow is `active`. Manual dispatch run 36845027421 (`workflow_dispatch`) ran one `deps-outdated` job, which failed and named `next` and `eslint-config-next` 16.3.7 → 16.3.8 and `@fission-ai/openspec` ^1.13.2 → ^1.14.0. That matches the local `npm run deps:outdated` on the same tree exactly.
- **Decision:** user, 2026-09-30 (spec-clarify, reading B).
- **Status:** resolved 2026-10-05. `gh run list --workflow deps-outdated.yml --event schedule` shows run 37319694071 (event `schedule`, branch `main`, one `deps-outdated` job, started 13:48 UTC; GitHub delayed the 06:00 cron). It failed naming five patch upgrades (`@tanstack/react-query`, `@tanstack/react-query-devtools`, `@types/node`, `@vitejs/plugin-react`, `jsdom`), exactly matching `npm run deps:outdated` run locally on `main` the same day. The user cleared the block; 8.1 is ticked and the change archived.

## add-author-poems

Archived at `openspec/changes/archive/2026-10-27-add-author-poems/`.

### add-author-poems · 6.4 — race and cache checks not recorded as scenarios

- **State:** skipped
- **Requirement:** FR-11, FR-12, FR-13, FR-14
- **What is missing:** recorded `@playwright/test` scenarios for the Gate 3 checks that need more than the dev server and the seed data: FR-13's directory → author cases (two clicks before the URL changes; skeleton, Back, the other author), the skeleton-and-Back cases for poem list → poem and author page → poem list, and the production-build checks of FR-11 (retry lock), FR-12 (error screen with the «Автор» trail) and FR-14 (cold failure, recovery a second after restart, one shared author read for two tabs). Only FR-13's "two quick clicks between poems" is recorded (`tests/web-qa-scenarios/poem-two-quick-clicks.spec.ts`).
- **Why:** the local seed data has one public author, and the second click needs a second public author as its target. Browser network throttling sends the whole page in one late response, so the skeleton never shows; only pausing the `supabase_rest_Poetry-Hub` container slows the server's author read. The FR-11, FR-12 and FR-14 checks also need `npm run build && npm run start` and stopping that container. The replay runs on `next dev` with neither.
- **Verified instead:** every case passed by hand in Gate 3 on 2026-10-27, recorded in commit 86d4552's body. FR-13 ran on `next dev` with the REST container paused, using a second public author made temporarily from the local QA row (last name set, then reset to NULL). FR-11, FR-12 and FR-14 ran on a local production build, with the REST container stopped or paused, and requests counted in the Kong access log.
- **Decision:** user, 2026-10-27 (Gate 4/5 finding CR-06/CR-13 on group 6).
- **Status:** open. To record them: add a second public author to the local seed data, and write the cases as `@local-stack` scenarios that pause the REST container and run against a production build. Both need a `tests.integration` health check, so the replay doesn't exclude them.

## refine-author-page-and-contact

Archived at `openspec/changes/archive/2026-10-27-refine-author-page-and-contact/`.

### refine-author-page-and-contact · 5.4 — contact dialog flows not recorded as scenarios

- **State:** skipped
- **Requirement:** FR-1
- **What is missing:** recorded `@playwright/test` scenarios for the contact dialog's auto-close (closes 3 s after the thank-you view, focus on «Связаться с нами», empty fields on reopen) and for «Закрыть» before 3 s cancelling it. The author page flows are recorded (`tests/web-qa-scenarios/author-page-sections.spec.ts`, plus the updated `author-poems-reading-path.spec.ts`).
- **Why:** both flows submit the contact form, and a scenario that touches a form must wait for hydration (web-qa recording rule 2), but the app has no hydration marker yet. Each successful send also reaches the real Telegram API, so the scenario would be `@external`.
- **Verified instead:** Gate 3 on 2026-10-27 passed both flows by hand: the thank-you view appeared at 986 ms and the dialog closed at about 3 995 ms with focus on «Связаться с нами»; «Закрыть» at about 0.85 s closed it at once, and a reopen at about 2.1 s stayed open past 12 s with an empty form. Unit tests in `src/features/contact/tests/components/ContactDialog.test.tsx` cover the timer cases.
- **Decision:** user, 2026-10-27 (Gate 3 recording question).
- **Status:** open. To record them: add the hydration marker (`PROGRESS.md` follow-up on the contact dialog scenarios), then record both flows as `@external` scenarios that wait for hydration before filling the form.

## add-poem-creation

Archived at `openspec/changes/archive/2026-10-29-add-poem-creation/`.

### add-poem-creation · 8.6 — create flow not recorded as a scenario

- **State:** skipped
- **Requirement:** FR-5, FR-7, FR-13
- **What is missing:** a recorded `@playwright/test` scenario for creating a poem: the «Поздравляем…» notice on `/account/poems/<id>`, gone after a reload and after Back/Forward, the form empty after Back, and the poem on the public page. The other flows of the change are recorded (`poem-management-guest-redirect`, `poem-management-breadcrumbs`, `new-poem-form-validation`, `poem-management-not-public`).
- **Why:** every run would create a real poem the app can't delete yet (no delete in this change). The rows pile up, change the seed authors' poem lists other scenarios rely on, and reach the 100-per-30-days limit after about 33 three-run recordings.
- **Verified instead:** Gate 3 on 2026-10-29 passed it by hand (with and without an illustration) and with a scratchpad Playwright probe against `next start`: notice shown once, Back to an empty form, Forward without the notice, «Добавление…» while pending, the poem on the public page. Unit tests cover `CreatedPoemNotice` and `NewPoemForm`. On the long-running dev server the own page briefly showed the 404 right after a create; the production build did not (`openspec/changes/archive/2026-10-29-add-poem-creation/_debug/own-poem-404-right-after-create-in-dev.md`).
- **Decision:** user, 2026-10-29 (Gate 3 recording question).
- **Status:** open. Poems can be deleted since `delete-poem` (2026-10-30), so the flow can now be recorded with a cleanup step that deletes the poem it created, the way `tests/web-qa-scenarios/delete-poem-happy-path.spec.ts` does. That scenario creates a poem only as setup: it does not check the «created» notice, its absence after a reload or Back/Forward, the empty form after Back, or the public page, so this entry stays open for those.

## delete-poem

Archived at `openspec/changes/archive/2026-11-03-delete-poem/`.

### delete-poem · 3.1 — replace the one-time notice mechanism with a server message shown before the redirect

- **State:** deferred (a requested redesign, not a gap in the delivered task)
- **Requirement:** FR-3, FR-4, FR-6 of delete-poem; FR-5 of add-poem-creation
- **What is missing:** a simpler notice flow. Today `useOneTimeValue` (`src/shared/lib/one-time-notice/`) carries the notice across a client-side navigation in a Zustand store, snapshots it on the first render, clears it in an effect, and dismisses it through a `setTimeout` in the effect cleanup (to tell a Strict Mode re-run from an `Activity` hide), plus a `queueMicrotask` re-read when a hidden route is revealed. The user wants instead: the action's result carries the message from the server, the page the author is on (the poem page) shows it, and only then the app navigates to the poem list. No store, no timer.
- **Why:** user review of group 3 (2026-10-30): the mechanism does not follow KISS and is hard to read and understand. Kept as is for now so delete-poem can continue; the spec, design, and code were left unchanged on the user's instruction.
- **Verified instead:** nothing; the current mechanism stays, covered by `use-one-time-value.test.tsx` and `CreatedPoemNotice.test.tsx`.
- **Decision:** user, 2026-10-30.
- **Status:** open. Open questions for the redesign: whether it also covers the session-expired notice on `/login` and the already-merged «Произведение добавлено» notice (add-poem-creation); how long the message stays on the poem page before the redirect; and how to keep the poem page from turning into the 404 first, since the delete action's `updateTag` re-renders the current route (design D4, Gate 1 P2). Needs its own OpenSpec change (or `opsx-update-review` on delete-poem before group 4) and new Claude Design mockups, since artboards 23 and 24 show the notices on the list and sign-in pages.

## public-collections

Archived at `openspec/changes/archive/2026-11-11-public-collections/`.

### public-collections · 7.2 — four copies of the free-poem and ordering rules

- **State:** deferred (a known cost of the repeat-per-feature rule, not a gap in the delivered task)
- **Requirement:** NFR-3 of public-collections; design Non-Goals and Gate 1 P5
- **What is missing:** one place for the rules "a free poem is one in no collection" and "newest first". They now live in four files: `src/features/poem-management/model/free-poems.ts`, `src/features/collection-management/model/collection-poems-nesting.ts`, `src/features/poems/model/uncollected-poems.ts` and `src/features/collections/model/nest-public-collections.ts`.
- **Why:** the project repeats a mirroring feature's logic in its own module instead of extracting it, and `shared/` takes only domain-free pieces (`docs/architecture.md`). Four copies are acceptable while the rules do not change.
- **Verified instead:** each copy has its own unit tests.
- **Decision:** user, 2026-11-10 (design Gate 1 P5).
- **Status:** resolved (drag-and-drop-ordering, groups 2 and 7). The order rule is now the stored `position`, applied by each read's `order by position, id`, so the models only keep the order given and none of them needed a change in step (group 2 updated their comments and tests). The two owner copies, `free-poems.ts` and `collection-poems-nesting.ts`, were deleted in group 7; `/account/poems` is arranged by `work-ordering/model/board-nesting.ts`, which keeps its own copy under the repeat-per-feature rule. Two copies of the public rules stay (`uncollected-poems.ts`, `nest-public-collections.ts`).

### public-collections · 7.2 — the owner's pages still read their own collections uncached

- **State:** deferred (a refactor with no visible change)
- **Requirement:** none (design Non-Goals)
- **What is missing:** switching `/account/poems` and the owner's collection pages to the public reads. They keep the uncached owner reads (`collection-management/dal/own-collections.ts`, `collection-poems.ts`) and `my_collected_poems()`.
- **Why:** now that membership and collections are public (ADR 0013), the owner's pages could share the public cache entry under `authorWorksTag(authorId)`. That would change which client reads what, with no change for the reader, and it would couple `collection-management` to the public reads that it never imports today.
- **Verified instead:** nothing; the owner's pages are unchanged, and `collection-management/tests/dal/own-collections.test.ts` pins that their reads still filter by the owner's own author id.
- **Decision:** user, 2026-11-10 (design Non-Goals).
- **Status:** open. drag-and-drop-ordering did not switch them: the board on `/account/poems` reads uncached with the cookie client (`work-ordering/dal/own-board.ts`, an explicit author filter), the same way the owner reads do, so the decision above is unchanged. `/account/poems` no longer calls `listOwnCollections` (deleted) or `listCollectedPoems`; the owner's collection page still reads `my_collected_poems()` through `listCollectedPoems`, so that function stays in the database.

## drag-and-drop-ordering

Archived at `openspec/changes/archive/2026-11-13-drag-and-drop-ordering/`.

### drag-and-drop-ordering · 5.1 — drag library spike failed on stacked lists

- **State:** resolved
- **Requirement:** FR-7, NFR-4
- **What is missing:** a drag library that moves a poem between stacked lists (and into an empty collection) with the keyboard. The spike of `@hello-pangea/dnd` 18.0.1 (Next 16.4.6, React 19.3, Compiler, Strict Mode, real Chromium) passed nested droppables by type, in-list and collection keyboard moves, focus return, Russian announcements and handle-only touch. It failed design R1: none of the four arrow keys leaves a vertical list for the list below or above, and an empty collection is unreachable.
- **Why:** the library maps only the left and right arrows to a neighbouring list and finds none when lists are stacked at full width. Also found: a `<button>` handle lifts only with `disableInteractiveElementBlocking` on every `Draggable`, and the library's live region is fixed to `aria-live="assertive"` while FR-7 and NFR-4 say polite.
- **Verified instead:** the spike results are in `PROGRESS.md`; the throwaway page lived only in the scratchpad.
- **Decision:** user, 2026-11-11: take the design R1 fallback, `@dnd-kit/core` with a custom keyboard coordinates getter. Design D5/R1, FR-7 wording and groups 5-6 need a re-plan (`opsx-update-review`), and the user swaps the dependency (uninstall `@hello-pangea/dnd`, install `@dnd-kit/core` and its sortable package with exact pins).
- **Status:** resolved (drag-and-drop-ordering, group 5: the `@dnd-kit` spike passed every item, including keyboard moves between stacked lists and into an empty collection; facts for group 6 are under task 5.1 in `tasks.md`).

## admin-moderation

Archived at `openspec/changes/archive/2026-11-17-admin-moderation/`.

### admin-moderation · 2.8 — hosted-project check not run

- **State:** skipped
- **Requirement:** FR-4, FR-6, FR-8, FR-17, NFR-1
- **What is missing:** the hosted-project half of the check: that the `postgres` role may update `auth.users` and delete `auth.sessions` there, and that Auth and Storage answer as they do locally (a blocked account is refused with the finite `banned_until`, a revoked refresh token stops, an admin removes another author's illustration and a non-admin cannot, the Before User Created hook rejects a banned address with HTTP 403 and `signup not allowed`).
- **Why:** the agent has no access to the hosted project, and the owner chose to run it at deploy.
- **Verified instead:** the same checks on the local stack, recorded in `openspec/changes/archive/2026-11-17-admin-moderation/_debug/admin-functions-auth-and-storage-check.md`; pgTAP covers the Storage policies and the hook's answers.
- **Decision:** user, 2026-11-13: defer to the deploy.
- **Status:** open. Natural place to close it is the deploy step (design Migration Plan, steps 1 and 2): after `supabase db push --remote=<ref>` and registering the hook in the dashboard, run the local probe steps against the hosted project. If the `postgres` role may not write `auth`, design D3's fallback applies (a `security definer` function owned by a role that holds the grant).

## admin-violations-feedback

Archived at `openspec/changes/archive/2026-11-20-admin-violations-feedback/`.

### admin-violations-feedback · 6.4 — real-email check not run

- **State:** skipped
- **Requirement:** FR-9, FR-11, FR-14
- **What is missing:** one warning and one block notice sent through Resend to an address the owner reads, and the owner's report that both emails arrive with the expected text and reason.
- **Why:** the owner chose to do it during the final testing of group 6, with the real `RESEND_API_KEY` and `EMAIL_FROM` from `.env.local`. Without a verified sender domain Resend sends only from `onboarding@resend.dev` to the account owner's own address.
- **Verified instead:** unit tests of the email module and the copy constants, and the Playwright replay with an empty key, where every send fails as `config` and no scenario mails a seed address.
- **Decision:** user, 2026-11-20: defer to the final testing of this group.
- **Status:** open. **Not a launch item** (ADR 0036: the first deploy sends no email). To close it once email delivery is turned on: start the dev server normally, add an author whose address the owner reads, send one warning and then block them, have the owner report both emails, then set this entry to `resolved` and tick 6.4 in `tasks.md`.

## seo-metadata

Archived at `openspec/changes/archive/2026-11-20-seo-metadata/`.

### seo-metadata · 6.5 — messenger preview check not run

- **State:** blocked
- **Requirement:** NFR-6
- **What is missing:** a real poem link pasted into Telegram, VK and WhatsApp, and a record of what each preview shows (title, description, picture), so a messenger that shows the generic site card is found.
- **Why:** no public address exists yet: the app is not deployed, and a local production build cannot be reached by the messengers' servers. The production address is decided (owner, 2026-12-04): Vercel's `*.vercel.app` one.
- **Verified instead:** the nine crawler user agents (Googlebot, YandexBot, bingbot, `TelegramBot (like TwitterBot)`, vkShare, WhatsApp, facebookexternalhit, Twitterbot, `Slackbot-LinkExpanding`) against the final production build: eight have `og:title`, `og:description`, `og:image` and the canonical link inside `<head>`, and Googlebot streams them after `</head>`, which it reads (task 5.5).
- **Decision:** none yet; the task's own text says to record the step here as blocked when no public address is available.
- **Status:** open, VK is left. Telegram and WhatsApp show the poem's title, its author and the illustration (the owner, first deploy, 2026-12-28; a 3.7 MB PNG). To close it: paste a poem link into VK, record what it shows, and add a bot that shows the generic card to `htmlLimitedBots` in `next.config.ts` (the full default pattern from task 1.4 plus the addition, with a comment). Then remove the `blocked` marker, tick 6.5 in `tasks.md` and set this entry to `resolved`.

## home-page-sections

Archived at `openspec/changes/archive/2026-11-23-home-page-sections/`.

### home-page-sections · 1.5 — «Все произведения» and «Все публикации» left out

- **State:** skipped
- **Requirement:** FR-2, FR-5
- **What is missing:** the links «Все произведения» (under the featured poems) and «Все публикации» (under the latest publications). Both would lead to a page listing every poem.
- **Why:** the site has no page that lists every poem, so there is nothing for the two links to open. A catalog page is a separate change, and the two links come with it.
- **Verified instead:** nothing; the home page ships without the links, and the section tests assert there are none.
- **Decision:** owner, 2026-11-21.
- **Status:** open. To close it: add a catalog page in its own change, then add the two links to the featured and latest sections and set this entry to `resolved`.

### home-page-sections · 7.3 — focus kept and removal announced on `/admin/home`

- **State:** skipped
- **Requirement:** FR-9
- **What is missing:** on `/admin/home`, after a keyboard drop or a click on «Убрать», keyboard focus returns to the page start (`document.activeElement` is `BODY`) instead of staying on the moved row's handle (or the next row after a remove), and a remove makes no live-region announcement, so a screen-reader user is not told the entry is gone.
- **Why:** Gate 3's Keyboard Pass found it. The change's spec and `ui-plan.md` do not ask for it, and the violation review list the page was copied from behaves the same way, so fixing it only here would make the two lists differ. Both lists should be fixed together in one change.
- **Verified instead:** lifting, moving and dropping by keyboard work and the moved order persists to `/`; the lifted handle has a visible focus ring; the move announcements («Выбрано…», «Положено на позицию…») are read.
- **Decision:** owner, 2026-11-23.
- **Status:** open. To close it: in a change that covers both the home list and the violation list, restore focus to the row after a move, move it to the neighbouring row (or the list heading when empty) after a remove, announce the removal in the live region, and add a keyboard test for each; then set this entry to `resolved`.

## home-contentful-content

Archived at `openspec/changes/archive/2026-11-24-home-contentful-content/`.

### home-contentful-content · 3.2 — shipped hero photo not measured by a test

- **State:** skipped
- **Requirement:** NFR-B2
- **What is missing:** the test that measures `public/home-hero.jpg` (99th-percentile luminance of its central band, the middle 60% of its height, full width) against the lightest-photo constant `#ececec` in `feedback-contrast.test.ts`.
- **Why:** the project has no JPEG decoder, and adding `sharp` as a devDependency only for this one test was judged excessive.
- **Verified instead:** the contrast test proves white text over the 50% scrim and `#ececec` meets 4.5:1 body and 3:1 large text in both themes; the style tests prove the scrim value and the stacking order. The photo itself and the overlay are checked by hand.
- **Decision:** owner, 2026-11-23.
- **Status:** resolved (2026-12-23). The shipped photo was replaced, and the owner looked at it on `/` in place of
  the banner and accepted it. Seen in a browser: light and dark
  themes at 360, 768 and 1280 px (light also at 1200 px). A
  one-off measurement of the new file gave a 99th-percentile gray of 232 in the central band (limit 236, `#ececec`),
  4.67:1 for white text under the scrim. No test measures the photo, so a later replacement needs the same check.

## pre-deploy-security-hardening

Archived at `openspec/changes/archive/2026-12-02-pre-deploy-security-hardening/`.

### pre-deploy-security-hardening · 4.5 — refresh of a Google session not checked with captcha on

- **State:** skipped
- **Requirement:** FR-5
- **What is missing:** a token refresh of a session opened by Google, with Auth captcha on.
- **Why:** it needs the owner's Google session to reach its expiry, and an automated Google sign-in is not practical.
- **Verified instead:** the owner signed in with Google with captcha on and stayed signed in after a reload; a password session's refresh grant succeeds without a token on the local stack. Per the design, captcha guards neither the refresh nor the PKCE grant.
- **Decision:** owner, 2026-11-28.
- **Status:** open

### pre-deploy-security-hardening · 11.3 — the hosted config check not run against the hosted project

- **State:** skipped
- **Requirement:** FR-14
- **What is missing:** one run of `npm run check:hosted` against the hosted project. Not seen against a real answer: the Management API's read-only query response (expected: a list with one row), the stored form of the password character sets, and `supabase migration list --remote=<ref>` as JSON (seen on the local stack only). Also unverified: that CLI 3 sends `SUPABASE_DB_PASSWORD` to the linked project when the ref is named with `--remote=<ref>`; no local check covers that path. Seen with a fake token on an IPv4-only network: `--remote=<ref>` stops on `DbConfigIpv6Error` (the direct database host has no IPv4 address) and suggests the connection pooler URL; if the real run hits it, `check:hosted` reports the migration list as unreadable, and the fix is a run from an IPv6 network, or first a try with the real token (it may reach the pooler without a URL; not confirmed). Never paste a URL that holds the database password into a command: it stays in shell history and the process list, and a URL target skips the link guard. If a URL cannot be avoided: `read -rs POOLER_URL`, then `npx supabase migration list --remote="$POOLER_URL"`, then `unset POOLER_URL`, and check that its host names the project ref. The script does not do this.
- **Why:** more changes will land before the deploy, so a run now would go stale.
- **Verified instead:** unit tests of every comparison and guard; the script without variables exits 1 and prints variable names only; field names read from the Management API's OpenAPI schema; the account query run on the local stack as `supabase_read_only_user` (the role bypasses row security and counted the six seeded accounts).
- **Decision:** owner, 2026-12-01.
- **Status:** resolved (first deploy: the owner ran the check against the hosted project on 2026-12-26, before the captcha was turned on, and closed the step). Its output was not recorded, so the points listed under "What is missing" stay unconfirmed: watch for them in the next run. The second run, with the captcha on, was skipped by the owner on 2026-12-28. Seen instead from outside that day: Google is the only provider on, and calls without a captcha token answer `captcha_failed`.

### pre-deploy-security-hardening · 12.3 — SonarQube Cloud analysis not yet seen on a pull request

- **State:** resolved (2026-12-02)
- **Requirement:** FR-17, NFR-5
- **What is missing:** a pull request into `main` showing the analysis, whether a pull request between two other branches is analysed, the first report's findings by severity, `docs/environment.md` and ADR 0027.
- **Why:** automatic analysis reads `.sonarcloud.properties` from `main` only. The file reaches `main` in PR #310, which the owner has to merge; then a pull request into `main` can be analysed.
- **Verified instead:** once PR #310 was merged: PR #310 and the `main` commit show the status `SonarCloud Code Analysis` (success), and PR #311 (a group branch into its parent) was not analysed; the settings took effect (798 analysed files, no tests, no `.d.ts`); the first report holds 6 open issues, none high (task 12.3 lists them). Before that: the file's name and keys were confirmed in the SonarQube Cloud docs, no workflow mentions a secret, and the `main` ruleset requires no analysis check.
- **Decision:** opsx-apply-git, 2026-12-02: run stopped waiting for the merge of PR #310 (owner chose the small PR).
- **Status:** resolved (pre-deploy-security-hardening, group 12: the owner merged PR #310 on 2026-12-02, and the analysis was seen on it; see task 12.3)

## assistant-mcp-reports

Archived at `openspec/changes/archive/2026-12-02-assistant-mcp-reports/`.

### assistant-mcp-reports · 1.4 — unset-variable behaviour of `.mcp.json` not checked

- **State:** obsolete
- **Requirement:** NFR-1
- **What is missing:** how Claude Code treats a `${VAR}` that is not set (one server disabled, or the whole `.mcp.json`), and the symptom and fix for `docs/assistant-reports.md`.
- **Why:** the task applied only if task 1.2 chose a Sentry bearer token. The owner saw no choice of permissions at the Sentry sign-in, and task 1.2 chose OAuth with deny rules, so `.mcp.json` holds no `${VAR}` reference.
- **Verified instead:** nothing; the question cannot arise with the chosen setup.
- **Decision:** owner, 2026-12-02 (no consent choice at the Sentry sign-in); the OAuth choice follows design D3.
- **Status:** open. To close it: if a bearer token or any `${NAME}` reference is added to `.mcp.json` later, do this check first and add the symptom to `docs/assistant-reports.md`.

### assistant-mcp-reports · 4.2 — SonarQube read-only header not compared without the headers

- **State:** skipped
- **Requirement:** FR-2, FR-3, FR-4
- **What is missing:** one connection to SonarQube Cloud without the `SONARQUBE_READ_ONLY` and `SONARQUBE_TOOLSETS` headers, and a comparison of its tool list with the 11 tools of task 1.1, to confirm the read-only header is honoured. Also the whole of 4.2 was run in a session that already had the servers approved, not a fresh one.
- **Why:** the comparison needs the owner to remove the headers from `.mcp.json` for a moment and sign in again in a browser; the owner chose to do it right before the deploy.
- **Verified instead:** with the headers set, the live tool list holds no write tool; the three SonarQube write tools are denied by name, so the assistant cannot call them whether or not the header is honoured. Live reads of all three services work; the denied Sentry and SonarQube write tools answered "No such tool available".
- **Decision:** owner, 2026-12-02: first to do it right before the deploy; then moved to the Deploy checklist in `docs/environment.md` ("Assistant connection") so that it does not hold back archiving the change.
- **Status:** open. To close it: connect without the headers, compare the lists, write the outcome here, and replace "not confirmed" in ADR 0032 and `docs/assistant-reports.md`. Restore the headers afterwards; the guard test fails if they are missing. Tick the item in the Deploy checklist.

## sonar-regex-backtracking

Archived at `openspec/changes/archive/2026-12-02-sonar-regex-backtracking/`.

### sonar-regex-backtracking · 4.2 — SonarQube S8786 findings not read yet

- **State:** skipped
- **Requirement:** NFR-3
- **What is missing:** the read of every S8786 finding in SonarQube Cloud's analysis of the pull request into `main`: none may be in the source files this change rewrote (`mask-error-message.ts`, `scrub-error-event.ts`, `email.constants.ts`, `markdown-format.ts`); a finding in a `tests/` file is expected and goes to the owner.
- **Why:** a group's pull request into its parent branch is not analysed on the free plan, so the analysis exists only once the pull request into `main` is open.
- **Verified instead:** each rewritten path is compared with the old code on generated strings, and the two patterns that took seconds now answer within 250 ms on the crafted input (group 1 to 3 tests); typecheck, lint, coverage, build and knip pass.
- **Decision:** owner, 2026-12-02: read only after the pull request into `main`; the group does not wait for it.
- **Status:** resolved (read 2026-12-04 through the MCP connection). The analysis of pull request #326 into `main` holds no issue of any rule, so no S8786 finding in the four source files or in a `tests/` file. The analysis of `main` after the merge holds four open issues (S6853, S9379 twice, S4036), none of them S8786. No finding's status was changed.

## vintage-design-upgrade

Archived at `openspec/changes/archive/2026-12-09-vintage-design-upgrade/`.

### vintage-design-upgrade · 6.1 — logo in Firefox dark and the tab icon not looked at

- **State:** skipped
- **Requirement:** FR-1, FR-2 (visual-identity)
- **What is missing:** the header logo looked at in Firefox under the dark colour scheme (the `<picture>` source switch), and the tab icon (`icon.svg`, `favicon.ico`) looked at in a real browser tab.
- **Why:** the assistant's browser is Chromium only and cannot see a real tab strip.
- **Verified instead:** in Chromium, the right logo file loads under each colour scheme and the alternative text is the link's name; the icon links and files are served and the files exist (brand-assets test); the rest of 6.1 is in `openspec/changes/archive/2026-12-09-vintage-design-upgrade/page-check.md`.
- **Decision:** owner, 2026-12-09: looks at both by hand before the deploy; the group does not wait for it.
- **Status:** resolved (first deploy): the owner looked at both on a local production build on 2026-12-23 and ticked the step, with no remark.

## author-not-found-404

Archived at `openspec/changes/archive/2026-12-16-author-not-found-404/`.

### author-not-found-404 · 1.2–1.5 — Real 404 for a missing author withdrawn

- **State:** obsolete
- **Requirement:** FR-1, FR-2
- **What is missing:** `/authors/<id>` for a missing or malformed id still answers 200 with the not-found screen and `noindex`. Tasks 1.2 to 1.5 (implementation, tests, scenario, verification) were not done.
- **Why:** the fix the spike found (the proxy candidate was not tried) removes the root `loading.tsx`, needs an estimated seven pages moved into route groups and makes the author page wait for its read; the gain is small for a page that is already `noindex`.
- **Verified instead:** the spike in design D1 of the change: the fix answers 404 for a missing author and 200 for a real one, and keeps an outage from reading as 404.
- **Decision:** owner, 2026-12-16.
- **Status:** open. Reopen if search tooling reports these pages as soft 404 errors that matter, or if the root `loading.tsx` is split for another reason; design D1 lists the four parts a fix needs.

### author-not-found-404 · 1.1 — Parts of the spike not checked

- **State:** skipped
- **Requirement:** FR-1, FR-2
- **What is missing:** client navigation to an author, the delay to the first byte on a deployed server, the loading state of the other routes after the restructure, the nested poem and collection pages, and the proxy candidate.
- **Why:** the change was withdrawn before the restructure was built.
- **Verified instead:** the HTTP statuses in design D1's table and the answer during a Supabase outage.
- **Decision:** owner, 2026-12-16.
- **Status:** open. Check these if the 404 is reopened.

## email-delivery-flag

Archived at `openspec/changes/archive/2026-12-19-email-delivery-flag/`.

### email-delivery-flag · 4.4 — direct calls to Supabase Auth not made

- **State:** skipped
- **Requirement:** NFR-2
- **What is missing:** password sign-up, password sign-in and recovery called directly against the deployed hosted project, without a captcha token; each must be refused.
- **Why:** nothing is deployed yet.
- **Verified instead:** the step is written in the Deploy checklist of `docs/environment.md` (Launch without email) and in section 7 of `docs/pre-deploy-checklist.md`; the calls were not run.
- **Decision:** opsx-propose-review, 2026-12-19: a deploy-time check by the owner.
- **Status:** resolved (first deploy, 2026-12-28): sign-up, password sign-in and recovery, each without a captcha token, answered HTTP 400 `captcha_failed`. The public `/auth/v1/settings` shows Google as the only provider on, so Email is off.

### email-delivery-flag · 4.4 — owner has not followed the checklist on an empty project

- **State:** skipped
- **Requirement:** NFR-2
- **What is missing:** the owner following `docs/pre-deploy-checklist.md` on an empty hosted project: sign up with Google, set no SMTP or letter template, and `npm run check:hosted` passes.
- **Why:** it is the first deploy itself.
- **Verified instead:** the documents were searched for SMTP, recovery and "Confirm sign up": each mention is marked as needed only with email delivery on.
- **Decision:** opsx-propose-review, 2026-12-19: a deploy-time check by the owner.
- **Status:** resolved (first deploy, 2026-12-25 to 2026-12-28): the owner followed the checklist on an empty project, signed up with Google and set no SMTP sender or letter template. The `check:hosted` half is 11.3 of `pre-deploy-security-hardening`: run on 2026-12-26, the second run skipped.

## database-backup-commands

Archived at `openspec/changes/archive/2026-12-28-database-backup-commands/`.

### database-backup-commands · 4.1, 6.3 — no restore into the hosted project

- **State:** obsolete
- **Requirement:** FR-5 (withdrawn)
- **What is missing:** a command that restores a backup into the hosted project, and its rehearsal.
- **Why:** too much work and risk for a command that only an emergency needs.
- **Verified instead:** nothing: the way back by hand into a new project (`docs/pre-deploy-checklist.md`, section 8) has not been tried.
- **Decision:** owner, 2026-12-28.
- **Status:** resolved (dropped).

### database-backup-commands · 6.1, 6.2 — not run against the hosted project

- **State:** skipped
- **Requirement:** FR-1, FR-7, FR-9, NFR-4
- **What is missing:** the owner's first `npm run db:backup`, `db:list` and `db:pull`, and a Google sign-in on the local copy.
- **Why:** the commands need the owner's disk password and login.
- **Verified instead:** the same steps on the local stack with a throwaway encrypted disk.
- **Decision:** owner, 2026-12-28.
- **Status:** open.

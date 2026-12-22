# Tasks

## 1. Uploads of at most 4 MB <!-- judgement-heavy -->

- [x] 1.1 Add `IMAGE_MAX_MEGABYTES = 4`, derive `IMAGE_MAX_BYTES` from it, and interpolate it in `photoTooLarge` and `illustrationTooLarge` (design D1) (FR-1); update the unit tests that assert 5 MiB or «5 МБ»: the schema, action, validator and re-encode tests use `IMAGE_MAX_BYTES` and `IMAGE_MAX_BYTES + 1` instead of literals, the component tests expect «Файл должен быть не больше 4 МБ.»; verify `npm run test:coverage` passes and `grep -rn "5 МБ\|5 \* 1024 \* 1024\|5 MiB" src` finds nothing
  - Result (2026-12-22): `npm run test:coverage` passes (6542 tests). The grep finds no old limit; its pattern also
    matches «4.5 MiB» and `4.5 * 1024 * 1024`, so it lists the spec's 4.5 MiB oversized files in the
    `PhotoFieldEditor` and `NewPoemForm` tests, and the re-encode test's `BUCKET_MAX_BYTES` (the buckets' 5 MiB):
    that test now refuses a copy of about 4.5 MiB, between the upload limit and the bucket's, which the old 6.75 MB
    noise image could not tell apart (design D1). Added: the photo action stores a PNG of exactly `IMAGE_MAX_BYTES`,
    and `NewPoemForm` rejects a 4.5 MiB PNG on pick and clears the error on a valid pick
- [x] 1.2 Set `serverActions.bodySizeLimit` to `"4.5mb"` with its comment rewritten for the 4 MB file (design D2), and add to `src/tests/next-config.test.ts` the value case and the parity case: `IMAGE_MAX_BYTES` plus a named 64 KiB form budget is at most 4 500 000 bytes and at most the body limit, held in the test as the named constant `4.5 * 1024 * 1024` (NFR-1); verify both pass, and that the parity case fails with `IMAGE_MAX_MEGABYTES` set to 5 (then restore it)
  - Result (2026-12-22): both pass; with `IMAGE_MAX_MEGABYTES` at 5 the parity case fails ("expected 5308416 to be
    less than or equal to 4500000"), and passes again once restored from a scratchpad copy
- [x] 1.3 Update the docs that state the old limits: `docs/business-features.md` (two lines, 5 MB → 4 MB), `docs/security-post-deploy.md` A02-5 (6 MB → 4.5 MB), the "Plans, regions and free-plan limits" item of `docs/environment.md` (its upload sentence, and "a daily keep-alive workflow" becomes four reads a day), and the `image-file/` line of `docs/architecture.md` (it gains `IMAGE_MAX_MEGABYTES`) (FR-1, NFR-1); verify the buckets' 5 MiB lines are unchanged and no other doc states 5 MB as the app's current upload limit; the deploy-preparation item and the defect table of `docs/pre-deploy-checklist.md` section 0 (ticked by the workflow follow-up), ADR bodies and `docs/deploy-checklist-review.md` stay as written
  - Result (2026-12-22): the 5 MiB lines left in `docs/` are the buckets' (`docs/environment.md` Storage item,
    checklist section 3) and section 0 of the checklist, kept as written
- [x] 1.4 On a local production build (`npm run build && npm run start`), as a public author: pick a 4.5 × 1024 × 1024-byte JPEG as the photo; on the add poem form pick a 4.5 × 1024 × 1024-byte PNG and a GIF renamed to `.png` as the illustration, and check that the error goes away after «Убрать иллюстрацию» and after a valid pick; then create a poem with the JPEG illustration the scenario "The largest allowed illustration reaches the app" describes (within 64 KiB below 4 × 1024 × 1024 bytes, mostly a metadata block) (FR-1, NFR-1); verify the scenarios "Too large, caught before sending" (author-profiles), "Illustration rules" (poem-management) and "The largest allowed illustration reaches the app" (deploy-readiness), and record the result here
  - Result (2026-12-22, production build on port 3100 with the password sign-in and the Turnstile test keys, as
    `author4@example.test`; scripted Chromium, not the `web-qa-manual-tester` agent): a real JPEG grown to
    4 718 592 bytes as the photo shows «Файл должен быть не больше 4 МБ.» under the field, as its description, with
    `aria-invalid`, no preview, «Сохранить» disabled and no request. On the add poem form, a real PNG of 4 718 592
    bytes and a GIF renamed to `.png` each show their error right after the pick, with no preview and with
    «Убрать иллюстрацию»; the submit sends nothing and moves focus to the picker; the error goes away after
    «Убрать иллюстрацию» and after a valid pick. A real JPEG of exactly 4 194 304 bytes, all but its 37 854 image bytes
    comment segments, created the poem (action status 200); the stored copy is 21 815 bytes, `image/jpeg`, 1600 × 900. Both
    test poems were deleted through the UI and no file of them is left. Only console error: the Vercel Analytics
    script's 404, expected off Vercel. Not measured: the request's exact byte count (the browser does not report a
    multipart body's size)

## 2. Vercel and Node configuration <!-- judgement-heavy -->

- [x] 2.1 Add `vercel.json` as design D3 shows, and a test in `src/tests/hosting-config.test.ts` that its regions are exactly `fra1` and its deployment rules are `main: true` and `**: false` (FR-2); verify the test passes
  - Result (2026-12-22): both cases failed with ENOENT before the file existed and pass with it. context7 (Vercel
    docs) confirms D3: `git.deploymentEnabled` keys are minimatch patterns, a branch matching several rules deploys
    when at least one is `true`, and Hobby selects any single region
- [x] 2.2 Add `engines.node` `24.x` to `package.json`, and a test in the same file that it equals `<.nvmrc major>.x`, its failure message naming both values (FR-3); verify the test passes, and that it fails with both values named when `.nvmrc` is changed to 26 (then restore it from a copy in the scratchpad, not with `git checkout`); the owner runs `npm install --package-lock-only` so `package-lock.json`'s root entry carries the same `engines`, and `npm ci` then passes
  - Result (2026-12-22): the test failed with "engines.node is "missing" but .nvmrc names Node 24, so it must be
    "24.x"" before the field existed, and passes with it. With `.nvmrc` at 26 it fails with "engines.node is "24.x" but
    .nvmrc names Node 26, so it must be "26.x""; `.nvmrc` was restored from a scratchpad copy and `git status` shows
    it unchanged. The owner ran `npm install --package-lock-only` (`git diff --numstat package-lock.json`: 3 added,
    0 removed, the root entry's `engines`) and `npm ci` passed (696 packages added)
- [x] 2.3 Write ADR 0037 "Only `main` deploys, in Frankfurt" (design D8) and add "Amended by 0037" to ADR 0017's status; ADR 0037 also notes that ADR 0019's remark on preview deployments no longer applies; drop the two preview deployment sentences from `docs/environment.md`: the last sentence of the `SITE_URL` item and the sentence on a Preview deployment's canonical links in the "Page metadata" checks; the messenger link-card check (step 5 there, `seo-metadata` 6.5) stays (FR-2); verify `grep -rn -i "preview" docs/environment.md` finds no sentence that treats preview deployments as in use, and `grep -rn -i "preview deployment" docs` lists only ADRs 0017, 0019 and 0037 and the checklist's deploy-preparation items
  - Result (2026-12-22): `grep -n -i "preview" docs/environment.md` finds only «Run the preview check» (the messenger
    link card, kept). `grep -rn -i "preview deployment" docs` lists ADRs 0017, 0019 and 0037 and checklist lines 64
    and 73 (the deploy-preparation items)
- [x] 2.4 Update `docs/pre-deploy-checklist.md` section 1 (the Node.js Version and Function Region items say `package.json` and `vercel.json` now set them, keeping the look under Settings after the first build), add to its section 7 a check that pushing a throwaway branch creates no deployment in Vercel's Deployments tab and that the production deployment's functions run in `fra1`, and update the Node.js item of `docs/environment.md` (FR-2, FR-3); verify the checklist names `engines.node` `24.x`, `fra1` and the branch check, and the environment.md Node.js item names `engines.node` `24.x`
  - Result (2026-12-22): checklist section 1 (Node 24 and Function Region items) and section 7 (the throwaway branch
    check, with `fra1`) name `engines.node` `24.x`, `fra1` and the branch check; the environment.md Node.js item names
    `engines.node` `24.x`. The items do not say what the Vercel settings will show after the first build: they ask the
    owner to look

## 3. Keep-alive <!-- judgement-heavy -->

- [x] 3.1 Add `scripts/keep-alive/ping.mjs`, the entry `scripts/keep-alive.mjs` and the `package.json` script `keep-alive` (design D5), and `scripts/tests/keep-alive.test.mjs` with an injected fetch for each outcome: 200 with an empty list, 302, 401, 503, timeout, network error, neither variable (both missing, both empty strings as GitHub passes them, and both only spaces), only the address, only the key (the other blank), an address with a trailing slash, an address with no scheme; each asserts the exit result, that a request was or was not made with only the `apikey` header, `redirect: "manual"` and a timeout signal to `/rest/v1/poems?select=id&limit=1` (no doubled slash), and that no printed line holds the body or the key (FR-4, NFR-2); verify the tests pass
  - Result (2026-12-22): 23 cases pass. Beyond the list: a 2xx that is not 200 (206), a key with a newline sent
    trimmed, a local `http://127.0.0.1:54321` address, and an address with no scheme (`xyz.supabase.co`,
    `localhost:54321`) or with a scheme that is not http or https (`ftp://…`, which `new URL` parses, so the script
    refuses it itself). With `redirect: "follow"` 10 cases failed; with `trim()` removed and success narrowed to
    status 200, 5 failed; the file was restored from a scratchpad copy
  - Review follow-up (2026-12-22): the review of this group added the entry script run as a child process against
    local `node:http` servers (CR-07), the refusal of a key that is not a publishable key (DR-03), a 2xx counted only
    with a JSON content type (CR-01), the cause's code in a network error line (CR-05) and a check that the signal is
    the one `AbortSignal.timeout` made (CR-08). The file now holds 45 cases; each new refusal was checked by turning
    its check off and watching its cases fail
- [x] 3.2 Add `.github/workflows/keep-alive.yml` (design D6) and a test in `scripts/tests/keep-alive-workflow.test.mjs` that reads it as text: the cron `17 */6 * * *`, `workflow_dispatch`, `permissions:` exactly once and only `contents: read`, no `secrets.`, both inputs from `vars.`, the only `run:` step `npm run keep-alive`, `timeout-minutes: 10`, and the action SHAs equal to those in `ci.yml` (FR-4, NFR-2); verify the test and `npm run knip` pass
  - Result (2026-12-22): 6 cases pass and `npm run knip` is clean. The test reads the file as text with comments
    dropped (no YAML parser is installed). With the cron changed to `17 0 * * *`, a second permission added, the
    checkout SHA zeroed and a `secrets.` reference put in, 4 cases failed, one per change; the file was restored from a
    scratchpad copy
  - Review follow-up (2026-12-22): the inputs are checked on the run step itself, not anywhere in the file (CR-08),
    and a `#` inside a value no longer counts as the start of a comment, so a `secrets.` reference after one is seen.
    The file now holds 8 cases
- [x] 3.3 Run `npm run keep-alive` by hand against the local stack: both variables set to the local address and publishable key, neither, only one, a wrong key, and a port nothing listens on (FR-4); verify each exit code and printed line matches its scenario, and record the result here
  - Result (2026-12-22, `npm run keep-alive` against the running local stack, its address and publishable key read
    from `supabase status -o json` into the scratchpad): both set printed `keep-alive: status 200`, exit 0, in 105 ms;
    neither printed the `::notice::` line, exit 0; only the address and only the key each printed the other
    variable's name, exit 1; `http://127.0.0.1:1` (nothing listens) printed `network error (TypeError)`, exit 1; an
    address with no scheme printed `SUPABASE_URL is not a valid address`, exit 1. A wrong key could not be tried on
    the local stack: it answers 200 to any key and to none (curl, three calls), so there is no refusal to read. It was
    replaced by a throwaway server in the scratchpad (ports 3191 to 3196, stopped by itself after 120 s) and the real
    `fetch`: a 401 whose body quotes the key printed `status 401` with neither body nor key, exit 1; a 302 to a second
    server that answers 200 printed `status 302`, exit 1, and the second server was never reached; a 503 printed
    `status 503`; a server that never answers printed `no answer within 30 s`, exit 1, after 30 s; the server that
    logged the request's headers saw `apikey` and no `authorization`, the rest were `fetch` defaults. Not measured: a
    hosted project (none exists), the `::notice::` line's look on GitHub and the first dispatch, which can only run
    from `main` (design, Risks)
  - Review follow-up (2026-12-22, after the script changed): the same run against the local stack still printed
    `keep-alive: status 200`, exit 0 (its PostgREST answers `application/json; charset=utf-8`); an unknown host
    (`https://….invalid`) printed `network error (TypeError, ENOTFOUND)`, exit 1; a port nothing listens on printed
    `network error (TypeError)` with no code, because Node gives none for a refused connection; the docs'
    placeholder `sb_publishable_…` printed `is not a publishable key`, exit 1
- [x] 3.4 Document the keep-alive: a "Keep-alive" item in `docs/environment.md` (the two repository variables and where to set them, why they are variables and not secrets, the schedule, GitHub's 60-day rule and how to turn the workflow back on); in `docs/pre-deploy-checklist.md` section 3, right after the migration push, set both variables and run the workflow by hand, its log showing status 200 and not the notice; in section 7, replace the first-run item with the first day's scheduled runs being green; add the keep-alive to `docs/testing.md`'s `scripts/tests` line and to the comment on the `scripts/tests` include in `vitest.config.mts` (FR-4); verify each item names the workflow and both variables
  - Result (2026-12-22): the Keep-alive item of `docs/environment.md` (the "Plans, regions and free-plan limits" item
    now points to it), the checklist's section 3 item and section 7 item, `docs/testing.md` and the `vitest.config.mts`
    comment are written. `grep` shows `keep-alive.yml` or the workflow's name and both `SUPABASE_URL` and
    `SUPABASE_PUBLISHABLE_KEY` in the environment.md and section 3 items; the section 7 item names `keep-alive.yml` and
    both variables too. Section 0's items and defect table stay as written (the workflow follow-up below)

## Workflow follow-up

- Once every PR of this change is merged into `main`: tick the deploy-preparation items of
  `docs/pre-deploy-checklist.md` section 0 (its keep-alive item then says four reads a day, not daily) and mark
  defects 1 to 4 done in its table, naming the PRs.

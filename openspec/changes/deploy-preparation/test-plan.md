# Test Plan

One row per acceptance criterion (the delta specs' scenarios). "Manual" rows are checks a task records by hand;
"owner" rows can be seen only on the hosted project and are steps of `docs/pre-deploy-checklist.md`.

| Requirement | Tests | Level |
|---|---|---|
| FR-1 photo: a 4.5 MiB JPEG chosen as the photo shows «Файл должен быть не больше 4 МБ.» and sends nothing | `PhotoFieldEditor` test (error text, accessible description, no action call) | integration |
| FR-1 photo: the same on a real production build | manual browser check, task 1.4 | end-to-end |
| FR-1 photo: a PNG of exactly 4 MiB whose copy fits passes both size checks and is stored | photo schema accepts `IMAGE_MAX_BYTES`; `validateImageFile` accepts `IMAGE_MAX_BYTES`; photo action stores a file of `IMAGE_MAX_BYTES` | unit, integration |
| FR-1 photo: a re-encoded copy over 4 MiB shows the size message and uploads nothing | `reencodeImage` returns `output-too-large` above `IMAGE_MAX_BYTES`; photo action maps it to «Файл должен быть не больше 4 МБ.» with no upload | unit, integration |
| FR-1 photo: the action called directly with `IMAGE_MAX_BYTES + 1` returns the field error, nothing uploaded | photo action test using `IMAGE_MAX_BYTES + 1` | integration |
| FR-1 photo: wrong type, valid PNG, stored type follows the content (unchanged) | existing photo validator, action and editor tests stay green | integration |
| FR-1 illustration: a 4.5 MiB PNG or a renamed GIF shows its error right after the pick, the form sends nothing, the error clears after «Убрать иллюстрацию» or a valid pick | `NewPoemForm` test expecting «Файл должен быть не больше 4 МБ.»; create action test with `IMAGE_MAX_BYTES + 1` | integration |
| FR-1 illustration: the same on a real production build | manual browser check, task 1.4 | end-to-end |
| FR-1 message: both size messages name the limit from `IMAGE_MAX_MEGABYTES` | `photoTooLarge` and `illustrationTooLarge` read «Файл должен быть не больше 4 МБ.» in the schema and form tests | unit |
| poem-management FR-4 (unchanged): empty form, whitespace only, title too long, indented first line, line breaks, title at the limit, text over the limit, bypassed form, genre removed | existing poem form and action tests stay green | integration |
| FR-2 `vercel.json`: regions exactly `fra1`, `main: true`, `**: false` | `hosting-config.test.ts` | unit |
| FR-2 a push to `main` builds a production deployment whose functions run in `fra1` | owner, checklist sections 1 and 7 (Settings → Functions after the first build) | end-to-end |
| FR-2 a push to another branch creates no deployment | owner, checklist section 7 (throwaway branch, Deployments tab) | end-to-end |
| FR-3 `engines.node` is `24.x` while `.nvmrc` names 24 | `hosting-config.test.ts` | unit |
| FR-3 `.nvmrc` changed and `engines.node` not: a test fails naming both | the same test, run once with `.nvmrc` set to 26 (task 2.2) | unit |
| FR-4 awake project: one read, 200 with an empty list, success | `keep-alive.test.mjs` (fake 200 `[]`; one request, `apikey` only, `redirect: "manual"`, timeout signal, exact path) | unit |
| FR-4 awake project against a real database | `npm run keep-alive` against the local stack, task 3.3; owner's hand run on the hosted project, checklist section 3 | end-to-end |
| FR-4 refused read: 302, 401 or 503 fail, the status is printed, no body or key | `keep-alive.test.mjs` cases 302, 401, 503 (printed lines checked for body and key) | unit |
| FR-4 refused read with a real wrong key | task 3.3 | end-to-end |
| FR-4 no answer within 30 s, or an unreachable address: fail naming a timeout or a network error | `keep-alive.test.mjs` timeout and network error cases; task 3.3 with a port nothing listens on | unit, end-to-end |
| FR-4 malformed address: no request, fail, the address variable named | `keep-alive.test.mjs` no-scheme case | unit |
| FR-4 not configured (missing, empty strings, spaces only): no request, notice, success | `keep-alive.test.mjs` three cases; task 3.3 with neither set | unit, end-to-end |
| FR-4 half configured: no request, fail naming the missing variable | `keep-alive.test.mjs` only-address and only-key cases; task 3.3 | unit, end-to-end |
| FR-4 address with a trailing slash: the path is not doubled | `keep-alive.test.mjs` trailing-slash case | unit |
| FR-4 schedule: dispatch, `17 */6 * * *`, only `run:` step `npm run keep-alive`, `timeout-minutes: 10` | `keep-alive-workflow.test.mjs` | unit |
| NFR-1 the body limit is `4.5mb` | `next-config.test.ts` value case | unit |
| NFR-1 a file limit that outgrows the request limit fails a test | `next-config.test.ts` parity case; checked once failing with `IMAGE_MAX_MEGABYTES` at 5 (task 1.2) | unit |
| NFR-1 the largest allowed illustration (a JPEG within 64 KiB below 4 MiB, mostly metadata) reaches the app and is stored | manual check on a production build, task 1.4 | end-to-end |
| NFR-2 no `secrets.`, `permissions:` once and only `contents: read`, both inputs from `vars.`, action SHAs as in `ci.yml` | `keep-alive-workflow.test.mjs` | unit |

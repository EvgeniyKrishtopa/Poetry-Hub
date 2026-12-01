# Code Style

Read before writing or changing a component, a helper, a type, a constant, or a comment. Folder roles and file naming live in `docs/architecture.md`; this file covers what goes inside a file and what gets its own.

## Comments

- Comment only what the code can't say itself: a non-obvious constraint, a subtle framework behavior, a security or accessibility reason, a deliberate trade-off. Explain *why*, never *what*.
- "Production code" below means application source: `src/` (tests excluded) and `next.config.ts`. Tooling and CI files (`.husky/`, `.github/`, `knip.jsonc`, …) keep their markers, since a requirement on them often has no test to carry one.
- Requirement markers (`implements <ID> of <change>`) belong in tests, on the test that verifies the requirement — `code-review`'s coverage check finds them there.
- Production code may carry a marker only for an `NFR-` that no test verifies; put it on the code that satisfies it. Never put an `FR-` marker in production code.
- A requirement about how code is written rather than what it does (tokens only, stays a Server Component, cache config) is specified as an `NFR-`, not an `FR-`.
- When removing a marker, keep the explanation that followed it only if it passes the first bullet, rewritten as a plain comment.
- A case these rules don't settle is raised for discussion, not decided silently.

## File granularity

### Components

- One component per file. A route file in `app/` holds only its default export; any other component it needs lives in a feature's `components/`.
- A top-level helper in a component file (anything that is not the component) moves to its own file: next to the component if only that component uses it (`SignInForm/submit-sign-in.ts`), or into `model/` if it's pure domain logic.
- Handlers declared inside the component body, using its hooks or state, stay there.

### Types

- Types that aren't domain model — props, variant unions (`ButtonVariant`) — live in `<Component>.types.ts` next to the component, not in the `.tsx`. A route file's own types go in `<route-file>.types.ts` next to it (`error.types.ts`).
- Domain types stay in `model/<name>.types.ts`.

### Functions outside components

- Functions that serve one piece of business logic stay together in one file; unrelated logic gets its own file.

### Constants

- A named constant lives in one file per level: `features/<name>/model/<name>.constants.ts` for a feature, `shared/config/constants.ts` for everything else (`app/`, `shared/`). Create the file with its first constant.
- A constant stays where it is when it is:
  - used by a single function and meaningless without it;
  - UI copy — it stays in the feature's messages file (`auth-messages.ts`);
  - declared in a server-only module;
  - Next.js route segment config — a literal in the route file (see `CLAUDE.md`).

## Explicit over terse

- No logical assignment (`??=`, `||=`, `&&=`): write the `if`, comparing strictly. `if (browserQueryClient === undefined) browserQueryClient = makeQueryClient();`
- No nested ternaries: use an `if` chain or a named function.
- Strict equality only (`===`, `!==`); no `== null`.
- Plain `??` and `?.` stay allowed.
- ESLint enforces all three bans: `logical-assignment-operators: ["error", "never"]`, `no-nested-ternary`, `eqeqeq`.
- Success is an explicit value, never the absence of a failure. Don't return `Failure | null`, where `null` means "go on", and then branch with `if (x !== null) return x` or `x ?? next()`. Return a discriminated result with an explicit success member, and branch on it:

  ```ts
  type WriteAccess = { readonly ok: true } | { readonly ok: false; readonly result: ProfileActionResult };

  const access = await checkWriteAccess();
  if (!access.ok) return access.result;
  ```

  Existing examples: `PhotoFileCheck`, `MyProfileResult`, `WriteAccess` in `features/authors/model/author.types.ts`. `null` stays fine for a value that is genuinely absent, where `null` is the negative case: `getCurrentUserId(): Promise<string | null>` returns no user. No lint rule enforces this, so reviews do (PR #82).

## One step per line

- Name each step. A call whose argument is another call or an `await` hides two steps in one line, and neither can be inspected, logged or stepped over when something fails. Write the inner step first, give its value a name, then pass the name:

  ```ts
  // Hard to read and debug: which step failed, and what did the first one return?
  return toAddCaseActionResult(await addViolationCase(parsedInput));

  // One step per line: the write, then its translation.
  const write = await addViolationCase(parsedInput);
  return toAddCaseActionResult(write);
  ```

- The same goes for other compressed expressions: a call chain, a spread or a ternary that carries a second step inside it. If a reader has to unpack it from the inside out, split it.
- This is about naming steps, not extracting helpers: don't add a function only to avoid a two-line body (see `docs/architecture.md` on repeating feature logic).
- Short, flat pipelines of pure, single-argument methods (`items.filter(isOpen).map(toRow)`) stay fine, since each stage reads left to right and has no `await`.
- No lint rule enforces this, so reviews do (PR #235).

## Failure lines on the server

- An unexpected failure the server catches goes through `reportServerFailure(line)` (`@/shared/lib/error-reporting`), which logs the line and sends it to the error tracker. An expected outcome (a refusal, a limit of the app's own, a cancel) stays a plain `console.error` or `console.warn`. ADR 0030 and FR-19 of `pre-deploy-security-hardening` say which is which; one failure is sent once.
- The line is the whole event message: it holds its reason and status in the line itself, with no double quotes and no JSON (masking would hide them), and no reader data. A new line writes them as `key=value` text.
- Never pass the caught value to the tracker with it: its message can quote row values.
- No lint rule enforces this, so reviews do.

## Rejected Server Action calls in the browser

- A rejected Server Action call that client code catches goes through `reportRejectedCall(operation, error, detail?)` (`@/shared/lib/error-reporting/report-rejected-call`), not `console.error`. It logs the line and, while the browser is online, sends the error itself.
- Pass the area and the operation (`[contact] action call rejected`); the reporter appends the error's type. Neither it nor `detail` holds what was submitted. The error's message reaches the tracker masked.
- A catch that handles only some errors and rethrows the rest reports only in the handling branch: what it rethrows reaches the error screen, which reports it. Next's redirect is let through first (`unstable_rethrow`).
- No lint rule enforces this, so reviews do.

## Route files compose, features render

- A route file passes a feature only the request data it needs, e.g. `<SignInPanel error={searchParams.then((params) => params.error)} />`, and renders the feature's component.
- Suspense boundaries and their fallbacks live inside the feature's component (`SignInPanel`, `HeaderAuthLinks`), not in the route file.
- TanStack Query prefetching and `HydrationBoundary` stay in the page (`docs/state-management.md`).

import type { ErrorEvent } from "@sentry/nextjs";

import { maskErrorMessage } from "./mask-error-message";

// Runs in the browser and on the server, so it has no `server-only`. An allow list: a field the SDK adds later stays
// out until someone adds it here. Cookies, headers, bodies, the user, extra data, tags and breadcrumbs can carry reader
// data, so none of them is copied; an exception's message is copied only masked.

type ExceptionValue = NonNullable<NonNullable<ErrorEvent["exception"]>["values"]>[number];
type StackFrame = NonNullable<NonNullable<ExceptionValue["stacktrace"]>["frames"]>[number];

/** Where a query string or a fragment starts: either can hold a token, such as the one in an `/auth/confirm` link. */
const QUERY_OR_FRAGMENT_START = /[?#]/;

const NOT_FOUND = -1;

function stripQuery(url: string): string {
  const start = url.search(QUERY_OR_FRAGMENT_START);
  return start === NOT_FOUND ? url : url.slice(0, start);
}

function stripOptionalQuery(url: string | undefined): string | undefined {
  return url === undefined ? undefined : stripQuery(url);
}

/** Where the code was, without local variables or source lines. */
function scrubFrame(frame: StackFrame): StackFrame {
  const filename = stripOptionalQuery(frame.filename);
  const absPath = stripOptionalQuery(frame.abs_path);
  return {
    filename,
    abs_path: absPath,
    function: frame.function,
    module: frame.module,
    lineno: frame.lineno,
    colno: frame.colno,
    in_app: frame.in_app,
    debug_id: frame.debug_id,
  };
}

/** The error's name, stack and masked message (`value`). */
function scrubException(exception: ExceptionValue): ExceptionValue {
  const value = exception.value === undefined ? undefined : maskErrorMessage(exception.value);
  const frames = exception.stacktrace?.frames?.map(scrubFrame);
  const mechanism = exception.mechanism;
  return {
    type: exception.type,
    value,
    stacktrace: frames === undefined ? undefined : { frames },
    mechanism: mechanism === undefined ? undefined : { type: mechanism.type, handled: mechanism.handled },
  };
}

function scrubRequest(request: ErrorEvent["request"]): ErrorEvent["request"] {
  if (request === undefined) return undefined;
  const url = stripOptionalQuery(request.url);
  return { url, method: request.method };
}

/** Only what says where the app ran. */
function scrubContexts(contexts: ErrorEvent["contexts"]): ErrorEvent["contexts"] {
  if (contexts === undefined) return undefined;
  return { runtime: contexts.runtime, os: contexts.os, browser: contexts.browser };
}

/** Sentry's `beforeSend`: rebuilds the event from the fields that cannot carry reader data. */
export function scrubErrorEvent(event: ErrorEvent): ErrorEvent {
  const values = event.exception?.values?.map(scrubException);
  const request = scrubRequest(event.request);
  const contexts = scrubContexts(event.contexts);
  return {
    type: event.type,
    event_id: event.event_id,
    timestamp: event.timestamp,
    level: event.level,
    platform: event.platform,
    release: event.release,
    environment: event.environment,
    // Carries the SDK's "never infer the IP address" setting.
    sdk: event.sdk,
    debug_meta: event.debug_meta,
    exception: values === undefined ? undefined : { values },
    request,
    contexts,
  };
}

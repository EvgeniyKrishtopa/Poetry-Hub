"use client";

import { DEFAULT_SCRIPT_ID, Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from "react";

import { Alert } from "../Alert/Alert";
import { TURNSTILE_GROUP_LABEL, TURNSTILE_UNAVAILABLE_MESSAGE } from "../ui-messages";

import { TURNSTILE_LOAD_TIMEOUT_MS } from "./turnstile-field.constants";
import type { TurnstileFieldProps } from "./TurnstileField.types";
import { useWidgetOptions } from "./use-widget-options";

/** The library keeps a script that failed; removed, the next widget asks Cloudflare again. */
function removeDeadScript(): void {
  document.getElementById(DEFAULT_SCRIPT_ID)?.remove();
}

/**
 * The captcha block of the sign-in, sign-up and contact forms. It loads Cloudflare's script when mounted, so a form
 * mounts it only while it is in use. When no token can be had, a danger alert stands in place of the block.
 */
export function TurnstileField({ onTokenChange, ref }: TurnstileFieldProps) {
  // A literal access: Next inlines only those into the browser bundle.
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const widgetRef = useRef<TurnstileInstance | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const { containerRef, options } = useWidgetOptions(() => {
    setLoaded(false);
    setFailed(false);
    // A removed widget's token must not stay in the form.
    onTokenChange(null);
  });

  // One object for the component's life: the library adds the script again when it gets a new one, so a blocked
  // script would be requested without end. No token exists yet when the script fails, so there is none to drop.
  const [scriptOptions] = useState(() => ({
    onError: () => {
      removeDeadScript();
      setFailed(true);
    },
  }));

  useImperativeHandle(
    ref,
    () => ({
      reset() {
        onTokenChange(null);
        widgetRef.current?.reset();
      },
    }),
    [onTokenChange],
  );

  function reportToken(token: string): void {
    setFailed(false);
    onTokenChange(token);
  }

  function dropToken(): void {
    onTokenChange(null);
  }

  function reportFailure(): void {
    setFailed(true);
    onTokenChange(null);
  }

  // The library has no timeout of its own: a script that neither loads nor errors would leave an empty block.
  const reportTimeout = useEffectEvent(() => {
    if (window.turnstile === undefined) removeDeadScript();
    reportFailure();
  });
  // Nothing to wait for once a notice shows.
  const waiting = options !== null && Boolean(siteKey) && !loaded && !failed;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => reportTimeout(), TURNSTILE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [waiting]);

  const unavailable = failed || !siteKey;

  return (
    <>
      {unavailable && <Alert tone="danger">{TURNSTILE_UNAVAILABLE_MESSAGE}</Alert>}
      {/* Kept mounted while failed: Turnstile retries by itself, and a later success brings the block back. */}
      <div
        ref={containerRef}
        role="group"
        aria-label={TURNSTILE_GROUP_LABEL}
        data-turnstile=""
        hidden={unavailable}
        className="min-h-[65px] w-full"
      >
        {options !== null && siteKey && (
          <Turnstile
            ref={widgetRef}
            siteKey={siteKey}
            options={options}
            className="mx-auto max-w-full"
            scriptOptions={scriptOptions}
            onWidgetLoad={() => setLoaded(true)}
            onSuccess={reportToken}
            onExpire={dropToken}
            onTimeout={dropToken}
            onError={() => {
              reportFailure();
              // Tells Turnstile the error is handled.
              return true;
            }}
            onUnsupported={reportFailure}
          />
        )}
      </div>
      <noscript>
        {/* Without JavaScript the empty block gives its place to the notice. */}
        <style>{"[data-turnstile]{display:none}"}</style>
        <Alert tone="danger">{TURNSTILE_UNAVAILABLE_MESSAGE}</Alert>
      </noscript>
    </>
  );
}

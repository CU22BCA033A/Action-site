"use client";

import { useState, useTransition } from "react";
import { shrinkImage } from "@/lib/client/shrink-image";
import type { ActionResult } from "@/lib/admin/result";

/** Largest upload the server accepts (Vercel refuses requests over 4.5 MB). */
const MAX_UPLOAD = 3.5 * 1024 * 1024;

/** Shrinks every photo in the form; returns a message when one is still too large. */
async function prepareUploads(fd: FormData): Promise<string | null> {
  for (const [name, value] of [...fd.entries()]) {
    if (!(value instanceof File) || value.size === 0) continue;
    const small = await shrinkImage(value, name === "logo" ? 800 : 1600, name === "logo");
    if (small !== value) fd.set(name, small, small.name);
    if (small.size > MAX_UPLOAD) return "That photo is too large to send even after shrinking. Choose another photo, or take a screenshot of it and upload that.";
  }
  return null;
}

/** A plain reason for a request that failed before the server could answer. */
function explainFailure(e: unknown): string {
  const text = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  if (typeof navigator !== "undefined" && !navigator.onLine) return "You are offline. Check the internet connection and try again.";
  if (/server action|failed to find|deployment/i.test(text)) return "The site was updated a moment ago. Reload this page, then save again.";
  if (/body exceeded|payload too large|413/i.test(text)) return "That photo is too large to send. Choose a smaller photo and try again.";
  return "The server could not finish this. Try again in a moment; if it keeps happening, open /api/health to see why.";
}

/**
 * Runs an admin server action with a pending state, keeps the last error and
 * field errors, and prevents a second submit while the first is running.
 * A redirect thrown by the action is passed through to Next.js.
 */
export function useAdminAction<I, T = undefined>(action: (input: I) => Promise<ActionResult<T>>) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult<T> | null>(null);

  function run(input: I, onDone?: (r: ActionResult<T>) => void) {
    if (pending) return;
    start(async () => {
      try {
        // Photos are shrunk again right before sending, in case Save was pressed
        // before the shrink that runs on picking a photo had finished.
        if (input instanceof FormData) {
          const tooBig = await prepareUploads(input);
          if (tooBig) {
            const r: ActionResult<T> = { ok: false, error: tooBig };
            setResult(r);
            onDone?.(r);
            return;
          }
        }
        const r = await action(input);
        setResult(r);
        onDone?.(r);
      } catch (e) {
        // Redirects are not errors; Next.js handles them.
        if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
        const r: ActionResult<T> = { ok: false, error: explainFailure(e) };
        setResult(r);
        onDone?.(r);
      }
    });
  }

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  return { run, pending, result, fieldErrors, reset: () => setResult(null) };
}

export function errorList(fieldErrors: Record<string, string>, labels: Record<string, string>) {
  return Object.entries(fieldErrors)
    .filter(([k]) => k in labels)
    .map(([name, message]) => ({ name, message: `${labels[name]}: ${message}` }));
}

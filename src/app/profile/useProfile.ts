"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { emptyProfile, type Profile } from "@/lib/profile";
import { describeProfileFieldErrors } from "@/lib/profileInput";

const LOAD_FAILED = "Could not load your profile. Please refresh the page to try again.";
const SAVE_FAILED = "Your latest changes are not saved yet.";
const SESSION_EXPIRED = "Your session has expired. Sign in again in another tab, then press Retry.";

async function readError(res: Response, fallback: string, sent?: Profile): Promise<string> {
  if (res.status === 401) return SESSION_EXPIRED;
  try {
    const body = await res.json();
    const fields = body?.error?.fields;
    if (sent && fields && typeof fields === "object" && Object.keys(fields).length > 0) {
      // Name the skill and evidence item the server rejected (PROF-1).
      return `${fallback} (${describeProfileFieldErrors(sent, fields as Record<string, string>).join("; ")})`;
    }
    return typeof body?.error?.message === "string"
      ? `${fallback} (${body.error.message})`
      : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Career Profile stored on the server (/api/profile) for the signed-in user.
 * Saves are optimistic and sent one at a time in order. If a save fails, the
 * user's edit stays on screen, `error` explains that it is not saved, and
 * `retry()` sends the current profile again. Any later successful save also
 * stores the earlier unsaved change, because each save sends the whole profile.
 * While a change is not yet stored, leaving the page asks for confirmation.
 */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const latest = useRef<Profile>(emptyProfile());
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (!res.ok) throw new Error(await readError(res, LOAD_FAILED));
        const body = (await res.json()) as { data: Profile };
        if (cancelled) return;
        latest.current = body.data;
        setProfile(body.data);
        setLoaded(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error && e.message ? e.message : LOAD_FAILED);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const send = useCallback((next: Profile): void => {
    queue.current = queue.current.then(async () => {
      try {
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ profile: next }),
        });
        if (!res.ok) throw new Error(await readError(res, SAVE_FAILED, next));
        // Only clear the error if nothing newer has been queued since.
        if (latest.current === next) {
          setError(null);
          setUnsaved(false);
        }
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : SAVE_FAILED);
      }
    });
  }, []);

  const save = useCallback(
    (next: Profile): void => {
      latest.current = next;
      setProfile(next);
      setUnsaved(true);
      send(next);
    },
    [send],
  );

  const retry = useCallback((): void => send(latest.current), [send]);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return { profile, loaded, error, save, retry };
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // Fallback still produces a v4-shaped UUID, which the API requires.
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.floor(Math.random() * 256) & (15 >> (Number(c) / 4)))).toString(16),
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { emptyProfile, type Profile } from "@/lib/profile";

const LOAD_FAILED = "Could not load your profile. Please refresh the page to try again.";
const SAVE_FAILED = "Could not save your profile. Your last change was undone; please try again.";

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    return typeof body?.error?.message === "string" ? `${fallback} (${body.error.message})` : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Career Profile stored on the server (/api/profile) for the signed-in user.
 * Saves are optimistic and sent one at a time in order; if one fails, the
 * profile reverts to the last version the server confirmed and `error` says so.
 */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmed = useRef<Profile>(emptyProfile());
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (!res.ok) throw new Error(await readError(res, LOAD_FAILED));
        const body = (await res.json()) as { data: Profile };
        if (cancelled) return;
        confirmed.current = body.data;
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

  // Bumped when a save fails: saves queued before the failure was seen were
  // built on top of the failed change, so they are dropped, not sent.
  const epoch = useRef(0);

  const save = useCallback((next: Profile): void => {
    setError(null);
    setProfile(next);
    const myEpoch = epoch.current;
    queue.current = queue.current.then(async () => {
      if (myEpoch !== epoch.current) return;
      try {
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ profile: next }),
        });
        if (!res.ok) throw new Error(await readError(res, SAVE_FAILED));
        confirmed.current = ((await res.json()) as { data: Profile }).data;
      } catch (e) {
        epoch.current += 1;
        setProfile(confirmed.current);
        setError(e instanceof Error && e.message ? e.message : SAVE_FAILED);
      }
    });
  }, []);

  return { profile, loaded, error, save };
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

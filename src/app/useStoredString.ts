"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Map<string, Set<() => void>>();

function notify(key: string) {
  listeners.get(key)?.forEach((l) => l());
}

/** `undefined` on the server and during hydration: not loaded yet. */
function getServerSnapshot(): string | null | undefined {
  return undefined;
}

/**
 * Raw string stored under `key` in localStorage, kept in sync across hook
 * instances and tabs. Storage is never read during the server render, so
 * hydration is consistent. Blocked storage reads as `null`; `save` returns
 * false if the write fails. A `null` key (e.g. while the signed-in user is
 * still loading) reads as not loaded and cannot be saved.
 */
export function useStoredString(key: string | null) {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (key === null) return () => {};
      let set = listeners.get(key);
      if (!set) listeners.set(key, (set = new Set()));
      set.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === key) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        set.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key],
  );

  const getSnapshot = useCallback((): string | null | undefined => {
    if (key === null) return undefined;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);

  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const save = useCallback(
    (value: string): boolean => {
      if (key === null) return false;
      try {
        window.localStorage.setItem(key, value);
      } catch {
        return false;
      }
      notify(key);
      return true;
    },
    [key],
  );

  return { raw, loaded: raw !== undefined, save };
}

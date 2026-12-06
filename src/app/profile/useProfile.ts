"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  parseProfile,
  serializeProfile,
  STORAGE_KEY,
  type Profile,
} from "@/lib/profile";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked: behave as an empty profile
  }
}

/** `undefined` on the server and during hydration: not loaded yet. */
function getServerSnapshot(): string | null | undefined {
  return undefined;
}

/**
 * Career Profile backed by localStorage. Storage is never read during the
 * server render, so hydration is consistent; corrupt data parses to empty.
 */
export function useProfile() {
  const raw = useSyncExternalStore(subscribe, readRaw, getServerSnapshot);
  const loaded = raw !== undefined;
  const profile = useMemo(() => parseProfile(raw), [raw]);

  const save = useCallback((next: Profile): boolean => {
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeProfile(next));
    } catch {
      return false;
    }
    listeners.forEach((l) => l());
    return true;
  }, []);

  return { profile, loaded, save };
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

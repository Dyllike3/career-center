"use client";

import { useCallback, useMemo } from "react";
import {
  parseProfile,
  serializeProfile,
  STORAGE_KEY,
  type Profile,
} from "@/lib/profile";
import { useStoredString } from "../useStoredString";

/**
 * Career Profile backed by localStorage. Storage is never read during the
 * server render, so hydration is consistent; corrupt data parses to empty.
 */
export function useProfile() {
  const { raw, loaded, save: saveRaw } = useStoredString(STORAGE_KEY);
  const profile = useMemo(() => parseProfile(raw), [raw]);
  const save = useCallback(
    (next: Profile): boolean => saveRaw(serializeProfile(next)),
    [saveRaw],
  );
  return { profile, loaded, save };
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

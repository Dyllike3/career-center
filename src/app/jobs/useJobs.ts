"use client";

import { useCallback, useEffect, useState } from "react";
import type { TargetJob } from "@/lib/contracts";

const LOAD_FAILED =
  "Could not load your jobs. Please refresh the page to try again.";
const SESSION_EXPIRED = "Your session has expired. Sign in again, then retry.";

export type JobFields = {
  title: string;
  company: string;
  url: string;
  description: string;
};

export type SaveResult = { ok: true } | { ok: false; message: string };

async function readFailure(res: Response, fallback: string): Promise<string> {
  if (res.status === 401) return SESSION_EXPIRED;
  try {
    const body = await res.json();
    const fields = body?.error?.fields;
    if (fields && typeof fields === "object")
      return `${fallback} ${Object.values(fields).join(" ")}`;
    if (typeof body?.error?.message === "string")
      return `${fallback} ${body.error.message}`;
  } catch {
    /* fall through */
  }
  return fallback;
}

/** Target jobs stored on the server (/api/jobs) for the signed-in user. */
export function useJobs() {
  const [jobs, setJobs] = useState<TargetJob[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        if (!res.ok)
          throw new Error(res.status === 401 ? SESSION_EXPIRED : LOAD_FAILED);
        const body = (await res.json()) as { data: TargetJob[] };
        if (cancelled) return;
        setJobs(body.data);
        setLoaded(true);
      } catch (e) {
        if (!cancelled)
          setLoadError(
            e instanceof Error && e.message ? e.message : LOAD_FAILED,
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const request = useCallback(
    async (
      url: string,
      method: string,
      body?: unknown,
      fail = "Not saved.",
    ) => {
      try {
        const res = await fetch(url, {
          method,
          headers:
            body === undefined
              ? undefined
              : { "content-type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        if (!res.ok)
          return { ok: false as const, message: await readFailure(res, fail) };
        return { ok: true as const, data: (await res.json()).data };
      } catch {
        return {
          ok: false as const,
          message: `${fail} Check your connection and try again.`,
        };
      }
    },
    [],
  );

  const add = useCallback(
    async (fields: JobFields): Promise<SaveResult> => {
      const result = await request(
        "/api/jobs",
        "POST",
        fields,
        "Your job was not saved.",
      );
      if (!result.ok) return result;
      setJobs((current) => [result.data as TargetJob, ...current]);
      return { ok: true };
    },
    [request],
  );

  const update = useCallback(
    async (id: string, fields: JobFields): Promise<SaveResult> => {
      const result = await request(
        `/api/jobs/${id}`,
        "PATCH",
        fields,
        "Your changes were not saved.",
      );
      if (!result.ok) return result;
      setJobs((current) =>
        current.map((j) => (j.id === id ? (result.data as TargetJob) : j)),
      );
      return { ok: true };
    },
    [request],
  );

  const remove = useCallback(
    async (id: string): Promise<SaveResult> => {
      const result = await request(
        `/api/jobs/${id}`,
        "DELETE",
        undefined,
        "The job was not deleted.",
      );
      if (!result.ok) return result;
      setJobs((current) => current.filter((j) => j.id !== id));
      return { ok: true };
    },
    [request],
  );

  return { jobs, loaded, loadError, add, update, remove };
}

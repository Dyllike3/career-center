"use client";

import { useCallback, useEffect, useState } from "react";
import type { TargetJob } from "@/lib/contracts";

const LOAD_FAILED = "Could not load your jobs.";
const SESSION_EXPIRED = "Your session has expired. Sign in again, then retry.";
const GONE = "This job no longer exists (it may have been deleted in another tab).";

export type JobFields = {
  title: string;
  company: string;
  url: string;
  description: string;
};

export type SaveResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      /** Per-field messages from the server, keyed by field name. */
      fields?: Record<string, string>;
      /** The job is gone on the server; the page should leave edit mode. */
      gone?: boolean;
    };

type Failure = {
  ok: false;
  message: string;
  status: number;
  fields?: Record<string, string>;
};

async function readFailure(res: Response, fallback: string): Promise<Failure> {
  if (res.status === 401) return { ok: false, message: SESSION_EXPIRED, status: 401 };
  try {
    const body = await res.json();
    const fields = body?.error?.fields;
    if (fields && typeof fields === "object") {
      return {
        ok: false,
        status: res.status,
        fields,
        message: `${fallback} ${Object.values(fields).join(" ")}`,
      };
    }
    if (typeof body?.error?.message === "string") {
      return {
        ok: false,
        status: res.status,
        message: `${fallback} ${body.error.message}`,
      };
    }
  } catch {
    /* fall through */
  }
  return { ok: false, status: res.status, message: fallback };
}

/** Target jobs stored on the server (/api/jobs) for the signed-in user. */
export function useJobs() {
  const [jobs, setJobs] = useState<TargetJob[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        if (!res.ok) throw new Error(res.status === 401 ? SESSION_EXPIRED : LOAD_FAILED);
        const body = (await res.json()) as { data: TargetJob[] };
        if (cancelled) return;
        setJobs(body.data);
        setLoadError(null);
        setLoaded(true);
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error && e.message ? e.message : LOAD_FAILED);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  /** Try loading the list again after a failure. */
  const retryLoad = useCallback(() => {
    setLoadError(null);
    setAttempt((n) => n + 1);
  }, []);

  const request = useCallback(async (url: string, method: string, body: unknown, fail: string) => {
    try {
      const res = await fetch(url, {
        method,
        headers: body === undefined ? undefined : { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) return await readFailure(res, fail);
      return { ok: true as const, data: (await res.json()).data };
    } catch {
      return {
        ok: false as const,
        status: 0,
        message: `${fail} Check your connection and try again.`,
      };
    }
  }, []);

  const add = useCallback(
    async (fields: JobFields): Promise<SaveResult> => {
      const result = await request("/api/jobs", "POST", fields, "Your job was not saved.");
      if (!result.ok) return { ok: false, message: result.message, fields: result.fields };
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
      if (!result.ok) {
        if (result.status === 404) {
          // Deleted elsewhere: drop the stale row instead of letting every retry fail.
          setJobs((current) => current.filter((j) => j.id !== id));
          return { ok: false, message: GONE, gone: true };
        }
        return { ok: false, message: result.message, fields: result.fields };
      }
      setJobs((current) => current.map((j) => (j.id === id ? (result.data as TargetJob) : j)));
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
      // A 404 means it is already gone, which is what the user asked for.
      if (!result.ok && result.status !== 404) return { ok: false, message: result.message };
      setJobs((current) => current.filter((j) => j.id !== id));
      return { ok: true };
    },
    [request],
  );

  /** Replace one job with a newer copy from the server (e.g. after its requirements changed). */
  const replaceJob = useCallback((job: TargetJob) => {
    setJobs((current) => current.map((j) => (j.id === job.id ? job : j)));
  }, []);

  return { jobs, loaded, loadError, retryLoad, add, update, remove, replaceJob };
}

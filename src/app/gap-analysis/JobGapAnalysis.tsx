"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { GapAnalysisItem, GapAnalysisResult } from "@/lib/contracts";
import { isAnalysis, readJobChoices, type JobChoice } from "@/lib/jobAnalysisResponse";
import { STATUS_LABELS, type SkillStatus } from "@/lib/profile";
import shared from "../profile/page.module.css";
import styles from "./JobGapAnalysis.module.css";

const ORDER: readonly SkillStatus[] = ["unknown", "self-reported", "confirmed-gap", "demonstrated"];

const LOAD_JOBS_FAILED = "Could not load your saved jobs.";
const SESSION_EXPIRED = "Your session has expired. Sign in again, then choose the job again.";
const GONE = "This job no longer exists. Choose another job.";
const ANALYZE_FAILED = "Could not analyze this job. Try again.";

function jobLabel(job: JobChoice): string {
  return job.company ? `${job.title} — ${job.company}` : job.title;
}

function failureMessage(status: number): string {
  if (status === 401) return SESSION_EXPIRED;
  if (status === 404) return GONE;
  return ANALYZE_FAILED;
}

/**
 * Gap analysis of a saved job against the user's profile. The analysis is computed on the
 * server on demand and never stored. Errors are plain text (not role="alert"): the page's
 * own form already uses alerts, and Next adds a route announcer with that role.
 */
export function JobGapAnalysis() {
  const [jobs, setJobs] = useState<JobChoice[] | null>(null);
  const [jobsError, setJobsError] = useState(false);
  const [jobId, setJobId] = useState("");
  const [result, setResult] = useState<GapAnalysisResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        if (cancelled) return;
        const choices = readJobChoices(body?.data);
        if (!choices) throw new Error("Invalid jobs response");
        setJobs(choices);
        setJobsError(false);
      } catch {
        if (cancelled) return;
        setJobs(null);
        setJobsError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  async function choose(id: string) {
    setJobId(id);
    const request = ++latest.current;
    setResult(null);
    setMessage(null);
    setBusy(false);
    if (id === "") return;
    setBusy(true);
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(id)}/gap-analysis`);
      if (latest.current !== request) return; // a newer choice replaced this one
      if (!res.ok) {
        setMessage(failureMessage(res.status));
        return;
      }
      const body = await res.json();
      if (latest.current !== request) return;
      if (!isAnalysis(body?.data, id)) throw new Error("Invalid analysis response");
      setResult(body.data);
    } catch {
      if (latest.current === request) setMessage(ANALYZE_FAILED);
    } finally {
      if (latest.current === request) setBusy(false);
    }
  }

  return (
    <section aria-labelledby="job-analysis-heading">
      <h2 id="job-analysis-heading">Analyze a saved job</h2>
      {jobsError ? (
        <>
          <p className={shared.muted}>{LOAD_JOBS_FAILED}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            Retry loading jobs
          </button>
        </>
      ) : jobs === null ? (
        <p className={shared.muted}>Loading saved jobs…</p>
      ) : jobs.length === 0 ? (
        <p className={shared.muted}>
          You have no saved jobs yet. Add one in the <Link href="/jobs">Job Center</Link>.
        </p>
      ) : (
        <div className={styles.picker}>
          <label htmlFor="job-analysis-select">Saved job</label>
          <select
            id="job-analysis-select"
            value={jobId}
            onChange={(e) => void choose(e.target.value)}
          >
            <option value="">Choose a job…</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {jobLabel(job)}
              </option>
            ))}
          </select>
        </div>
      )}
      {busy && <p className={shared.muted}>Analyzing…</p>}
      {message && <p className={shared.muted}>{message}</p>}
      {result && <AnalysisResult result={result} />}
    </section>
  );
}

function AnalysisResult({ result }: { result: GapAnalysisResult }) {
  if (result.items.length === 0) {
    return (
      <p className={shared.muted}>
        This job has no saved requirements yet. Find and save them in the{" "}
        <Link href="/jobs">Job Center</Link>.
      </p>
    );
  }
  return (
    <>
      <ul className={styles.summary} aria-label="Job analysis summary">
        {ORDER.map((status) => (
          <li key={status}>
            {STATUS_LABELS[status]}: {result.counts[status]}
          </li>
        ))}
      </ul>
      <p className={shared.notice}>
        Unknown means not enough information, not a gap. Only skills you confirmed as a gap are
        listed as Confirmed gap.
      </p>
      {ORDER.map((status) => {
        const items = result.items.filter((item) => item.category === status);
        if (items.length === 0) return null;
        return <Group key={status} status={status} items={items} />;
      })}
    </>
  );
}

function Group({ status, items }: { status: SkillStatus; items: GapAnalysisItem[] }) {
  const headingId = `job-analysis-${status}`;
  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <h3 id={headingId}>
        Job requirements: {STATUS_LABELS[status]}
      </h3>
      <ul className={styles.items}>
        {items.map((item) => (
          <li key={item.requirementId}>
            <span>{item.requirementName}</span>
            <span className={styles.importance}>{item.importance}</span>
            {item.clarification && (
              <p className={styles.prompt}>
                {item.clarification} <Link href="/profile">Update your profile</Link>
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

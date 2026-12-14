"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ApplicationRecord } from "@/lib/contracts";
import { APPLICATION_STAGES, readApplications } from "@/lib/applications";
import { readJobChoices, type JobChoice } from "@/lib/jobAnalysisResponse";
import styles from "../profile/page.module.css";
const blank = {
  company: "",
  role: "",
  stage: "saved",
  appliedOn: "",
  notes: "",
  targetJobId: "",
};
export function Applications() {
  const [records, setRecords] = useState<ApplicationRecord[]>([]),
    [jobs, setJobs] = useState<JobChoice[]>([]),
    [draft, setDraft] = useState(blank),
    [editing, setEditing] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [filter, setFilter] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/applications"), fetch("/api/jobs")])
      .then(async ([a, j]) => {
        if (!a.ok || !j.ok) throw Error();
        const records = readApplications((await a.json()).data),
          jobs = readJobChoices((await j.json()).data);
        if (!jobs) throw Error();
        if (active) {
          setRecords(records);
          setJobs(jobs);
          setError("");
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Could not load applications. Sign in or retry.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/applications", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...draft, ...(editing ? { id: editing } : {}) }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(
          body?.error?.code === "validation_failed"
            ? body.error.message
            : "Could not save application. Your input is retained.",
        );
        return;
      }
      const [record] = readApplications([body.data]);
      setRecords((old) => [record, ...old.filter((r) => r.id !== record.id)]);
      setEditing("");
      setDraft(blank);
      setNotice("Application saved.");
    } catch {
      setError("Could not save application. Your input is retained.");
    } finally {
      setBusy(false);
    }
  }
  function edit(record: ApplicationRecord) {
    setEditing(record.id);
    setDraft({
      company: record.company,
      role: record.role,
      stage: record.stage,
      appliedOn: record.appliedOn ?? "",
      notes: record.notes ?? "",
      targetJobId: record.targetJobId ?? "",
    });
    setError("");
    setNotice("");
  }
  return (
    <main className={styles.page}>
      <h1>Application Tracker</h1>
      <p>Track your own applications and update stages, dates and notes.</p>
      <p>
        <Link href="/jobs">Job Center</Link> ·{" "}
        <Link href="/planner">Career Planner</Link>
      </p>
      {error && (
        <p role="alert">
          {error}
          <button
            disabled={busy}
            onClick={() => {
              setLoaded(false);
              setBusy(true);
              setAttempt((n) => n + 1);
            }}
          >
            Retry loading
          </button>
        </p>
      )}
      <p role="status">{busy ? "Loading…" : notice}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={busy || !loaded}>
          <legend>{editing ? "Edit application" : "Add application"}</legend>
          <label>
            Company
            <input
              required
              maxLength={150}
              value={draft.company}
              onChange={(e) =>
                setDraft((d) => ({ ...d, company: e.target.value }))
              }
            />
          </label>
          <label>
            Role
            <input
              required
              maxLength={150}
              value={draft.role}
              onChange={(e) =>
                setDraft((d) => ({ ...d, role: e.target.value }))
              }
            />
          </label>
          <label>
            Application stage
            <select
              aria-label="Application stage"
              value={draft.stage}
              onChange={(e) =>
                setDraft((d) => ({ ...d, stage: e.target.value }))
              }
            >
              {APPLICATION_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Applied on
            <input
              type="date"
              value={draft.appliedOn}
              onChange={(e) =>
                setDraft((d) => ({ ...d, appliedOn: e.target.value }))
              }
            />
          </label>
          <label>
            Application notes
            <textarea
              maxLength={4000}
              value={draft.notes}
              onChange={(e) =>
                setDraft((d) => ({ ...d, notes: e.target.value }))
              }
            />
          </label>
          <label>
            Linked target job
            <select
              aria-label="Linked target job"
              value={draft.targetJobId}
              onChange={(e) =>
                setDraft((d) => ({ ...d, targetJobId: e.target.value }))
              }
            >
              <option value="">No linked job</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">
            {editing ? "Save application changes" : "Add application"}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing("");
                setDraft(blank);
                setError("");
              }}
            >
              Cancel edit
            </button>
          )}
        </fieldset>
      </form>
      <label>
        Filter by stage
        <select
          aria-label="Filter by stage"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All stages</option>
          {APPLICATION_STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <h2>Your applications</h2>
      {loaded && !records.length && !busy && <p>No applications yet.</p>}
      {records.length > 0 &&
        !records.some((r) => !filter || r.stage === filter) && (
          <p>No applications match this stage.</p>
        )}
      <ul aria-label="Applications">
        {records
          .filter((r) => !filter || r.stage === filter)
          .map((r) => (
            <li key={r.id} aria-label={`${r.company}: ${r.role}`}>
              <h3>
                {r.role} at {r.company}
              </h3>
              <p>Stage: {r.stage}</p>
              {r.appliedOn && <p>Applied on: {r.appliedOn}</p>}
              {r.notes && <p>{r.notes}</p>}
              {r.targetJobId && (
                <p>
                  Linked job:{" "}
                  {jobs.find((j) => j.id === r.targetJobId)?.title ??
                    "Previously linked job"}
                </p>
              )}
              <button disabled={busy} onClick={() => edit(r)}>
                Edit {r.company}: {r.role}
              </button>
            </li>
          ))}
      </ul>
    </main>
  );
}

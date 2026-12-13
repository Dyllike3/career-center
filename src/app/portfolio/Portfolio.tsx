"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CareerRecommendation } from "@/lib/contracts";
import { readJobChoices, type JobChoice } from "@/lib/jobAnalysisResponse";
import { readRecommendations } from "@/lib/portfolio";
import styles from "../profile/page.module.css";
export function Portfolio() {
  const [jobs, setJobs] = useState<JobChoice[]>([]);
  const [saved, setSaved] = useState<CareerRecommendation[]>([]);
  const [proposals, setProposals] = useState<CareerRecommendation[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [jobId, setJobId] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const sequence = useRef(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/jobs").then(async (r) => {
        if (!r.ok) throw Error();
        const jobs = readJobChoices((await r.json()).data);
        if (!jobs) throw Error();
        return jobs;
      }),
      fetch("/api/recommendations").then(async (r) => {
        if (!r.ok) throw Error();
        return readRecommendations((await r.json()).data);
      }),
    ])
      .then(([jobs, saved]) => {
        if (active) {
          setJobs(jobs);
          setSaved(saved);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError("Could not load portfolio data. Sign in or retry.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  async function generate() {
    const token = ++sequence.current;
    setBusy(true);
    setError("");
    setNotice("");
    setProposals([]);
    setSelected([]);
    try {
      const res = await fetch(`/api/recommendations?targetJobId=${encodeURIComponent(jobId)}`);
      if (!res.ok) throw Error();
      const items = readRecommendations((await res.json()).data);
      if (sequence.current === token) setProposals(items);
    } catch {
      if (sequence.current === token)
        setError("Could not generate suggestions. Check the job and retry.");
    } finally {
      if (sequence.current === token) setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetJobId: jobId, proposalIds: selected }),
      });
      if (!res.ok) throw Error();
      setSaved(readRecommendations((await res.json()).data));
      setSelected([]);
      setNotice("Selected recommendations saved.");
    } catch {
      setError(
        "Could not save. Suggestions may have changed; generate them again. Your selection is retained.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.page}>
      <h1>Portfolio Recommendations</h1>
      <p>
        Suggestions use your saved job and current profile. Unknown means not enough information,
        not a gap. Nothing is saved until you select and confirm.
      </p>
      <p>
        <Link href="/jobs">Job Center</Link> · <Link href="/planner">Career Planner</Link>
      </p>
      {error && (
        <p role="alert">
          {error} <button onClick={() => setAttempt((n) => n + 1)}>Retry loading</button>
        </p>
      )}
      <p role="status">{busy ? "Loading…" : notice}</p>
      <label htmlFor="portfolio-job">Target job</label>
      <select
        id="portfolio-job"
        disabled={busy}
        value={jobId}
        onChange={(e) => {
          sequence.current++;
          setJobId(e.target.value);
          setProposals([]);
          setSelected([]);
          setNotice("");
        }}
      >
        <option value="">Choose a job…</option>
        {jobs.map((j) => (
          <option key={j.id} value={j.id}>
            {j.title}
          </option>
        ))}
      </select>
      {!busy && !jobs.length && <p>No saved jobs. Add a target job first.</p>}
      <button disabled={busy || !jobId} onClick={() => void generate()}>
        Generate suggestions
      </button>
      <h2>Suggestions for review</h2>
      {!proposals.length && !busy && (
        <p>
          No suggestions to show. Choose a job with saved requirements; demonstrated requirements
          need no suggestion.
        </p>
      )}
      <ul aria-label="Portfolio suggestions">
        {proposals.map((p) => (
          <li key={p.id}>
            <label>
              <input
                type="checkbox"
                disabled={busy}
                checked={selected.includes(p.id)}
                onChange={(e) =>
                  setSelected((s) =>
                    e.target.checked ? [...s, p.id] : s.filter((id) => id !== p.id),
                  )
                }
              />
              {p.title}
            </label>
            <p>{p.rationale}</p>
            <p>
              {p.kind} · {p.estimatedHours} hours · {p.skillNames.join(", ")}
            </p>
          </li>
        ))}
      </ul>
      <button disabled={busy || !selected.length} onClick={() => void save()}>
        Save selected recommendations
      </button>
      <h2>Saved recommendations</h2>
      {!saved.length && <p>No recommendations saved yet.</p>}
      <ul aria-label="Saved recommendations">
        {saved.map((p) => (
          <li key={p.id}>
            <strong>{p.title}</strong>
            <p>{p.rationale}</p>
            <p>{p.estimatedHours} hours</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

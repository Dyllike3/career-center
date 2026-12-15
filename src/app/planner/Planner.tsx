"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ActionPlan, CareerRecommendation } from "@/lib/contracts";
import { readPlans, ITEM_STATUSES } from "@/lib/planner";
import { readRecommendations } from "@/lib/portfolio";
import { readJobChoices, type JobChoice } from "@/lib/jobAnalysisResponse";
import styles from "../profile/page.module.css";
export function Planner() {
  const [recs, setRecs] = useState<CareerRecommendation[]>([]),
    [plans, setPlans] = useState<ActionPlan[]>([]),
    [jobs, setJobs] = useState<JobChoice[]>([]),
    [selected, setSelected] = useState<string[]>([]);
  const [hours, setHours] = useState("5"),
    [weeks, setWeeks] = useState("4"),
    [start, setStart] = useState(new Date().toISOString().slice(0, 10)),
    [job, setJob] = useState("");
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all(
      ["/api/recommendations", "/api/plans", "/api/jobs"].map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw Error();
        return (await res.json()).data;
      }),
    )
      .then(([r, p, j]) => {
        const recs = readRecommendations(r),
          plans = readPlans(p),
          jobs = readJobChoices(j);
        if (!jobs) throw Error();
        if (active) {
          setRecs(recs);
          setPlans(plans);
          setJobs(jobs);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError("Could not load planner. Sign in or retry.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  async function create() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          recommendationIds: selected,
          hoursPerWeek: Number(hours),
          weeks: Number(weeks),
          startDate: start,
          ...(job ? { targetJobId: job } : {}),
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(
          body?.error?.code === "validation_failed"
            ? body.error.message
            : "Could not create plan. Check selected recommendations and retry.",
        );
        return;
      }
      const [plan] = readPlans([body.data]);
      setPlans((p) => [plan, ...p]);
      setSelected([]);
      setNotice("Plan created.");
    } catch {
      setError("Could not create plan. Your input is retained.");
    } finally {
      setBusy(false);
    }
  }
  async function update(planId: string, itemId: string, status: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/plans/${planId}/items`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ itemId, status }),
      });
      if (!res.ok) throw Error();
      const [plan] = readPlans([(await res.json()).data]);
      setPlans((p) => p.map((old) => (old.id === plan.id ? plan : old)));
      setNotice("Task updated.");
    } catch {
      setError("Could not update task. Retry; your saved status is unchanged.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.page}>
      <h1>Career Planner</h1>
      <p>
        Choose saved recommendations and the time you can spend. Large tasks are split across weeks;
        work that exceeds capacity is rejected.
      </p>
      <p>
        <Link href="/portfolio">Portfolio Recommendations</Link> ·{" "}
        <Link href="/applications">Application Tracker</Link>
      </p>
      {error && (
        <p role="alert">
          {error}
          <button onClick={() => setAttempt((n) => n + 1)}>Retry loading</button>
        </p>
      )}
      <p role="status">{busy ? "Loading…" : notice}</p>
      <fieldset disabled={busy}>
        <legend>Create a time-budgeted plan</legend>
        <label>
          Hours per week
          <input
            type="number"
            min="1"
            max="40"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </label>
        <label>
          Weeks
          <input
            type="number"
            min="1"
            max="52"
            value={weeks}
            onChange={(e) => setWeeks(e.target.value)}
          />
        </label>
        <label>
          Start date
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          Plan target job
          <select value={job} onChange={(e) => setJob(e.target.value)}>
            <option value="">No specific job</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
        </label>
        <p>
          Capacity: {Number(hours) * Number(weeks) || 0} hours. Selected effort:{" "}
          {recs
            .filter((r) => selected.includes(r.id))
            .reduce((sum, r) => sum + (r.estimatedHours ?? 0), 0)}{" "}
          hours.
        </p>
        {!recs.length && <p>No saved recommendations. Save suggestions in Portfolio first.</p>}
        <ul aria-label="Recommendations to plan">
          {recs.map((r) => (
            <li key={r.id}>
              <label>
                <input
                  type="checkbox"
                  checked={selected.includes(r.id)}
                  onChange={(e) =>
                    setSelected((s) =>
                      e.target.checked ? [...s, r.id] : s.filter((id) => id !== r.id),
                    )
                  }
                />
                {r.title} ({r.estimatedHours} hours)
              </label>
            </li>
          ))}
        </ul>
        <button disabled={!selected.length} onClick={() => void create()}>
          Create plan
        </button>
      </fieldset>
      <h2>Saved plans</h2>
      {!plans.length && <p>No plans yet.</p>}
      {plans.map((p, index) => (
        <section key={p.id} aria-label={`Plan ${index + 1}`}>
          <h3>
            {p.hoursPerWeek} hours/week for {p.weeks} weeks
          </h3>
          <p>
            {p.items.filter((i) => i.status === "done").length} of {p.items.length} tasks done
          </p>
          <ul>
            {p.items.map((i) => (
              <li key={i.id}>
                <strong>{i.title}</strong>
                <p>
                  {i.estimatedHours} hours · Due {i.dueDate}
                </p>
                <label>
                  Task status: {i.title}
                  <select
                    aria-label={`Task status: ${i.title}`}
                    disabled={busy}
                    value={i.status}
                    onChange={(e) => void update(p.id, i.id, e.target.value)}
                  >
                    {ITEM_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

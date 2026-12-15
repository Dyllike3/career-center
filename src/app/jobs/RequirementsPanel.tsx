"use client";

import { useEffect, useRef } from "react";
import type { TargetJob } from "@/lib/contracts";
import { useRequirements } from "./useRequirements";
import styles from "./page.module.css";

/** Requirements of one job: saved ones, plus the AI-suggest-then-confirm workflow. */
export function RequirementsPanel({
  job,
  onJobChange,
}: {
  job: TargetJob;
  onJobChange: (job: TargetJob) => void;
}) {
  const r = useRequirements(job, onJobChange);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The row the user just used may be gone (saved or removed), which drops keyboard focus.
  useEffect(() => {
    if (r.focusTick > 0) headingRef.current?.focus();
  }, [r.focusTick]);
  const headingId = `job-${job.id}-requirements`;
  const selectedCount = r.proposals?.filter((p) => p.selected).length ?? 0;
  const noDescription = !job.description;

  return (
    <section aria-labelledby={headingId} className={styles.requirements}>
      <h4 id={headingId} ref={headingRef} tabIndex={-1}>
        Requirements
      </h4>

      {job.requirements.length > 0 ? (
        <ul aria-label="Saved requirements" className={styles.requirementList}>
          {job.requirements.map((req) => (
            <li key={req.id}>
              <span>{req.name}</span> <span className={styles.muted}>({req.importance})</span>
              {req.sourceQuote && <q className={styles.muted}>{req.sourceQuote}</q>}{" "}
              <button
                type="button"
                aria-label={`Remove ${req.name}`}
                disabled={r.removingId !== null}
                onClick={() => r.remove(req.id)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>No requirements saved yet.</p>
      )}

      <div className={styles.actions}>
        <button type="button" disabled={noDescription || r.finding || r.saving} onClick={r.find}>
          Find requirements
        </button>
      </div>
      <p className={styles.muted}>
        When real AI is enabled, the job title, company and description are processed by OpenAI.
        Do not include confidential information.
      </p>
      {noDescription && (
        <p className={styles.muted}>Add a job description to find its requirements.</p>
      )}

      <p aria-live="polite" className={styles.muted}>
        {r.finding ? "Looking for requirements…" : r.message}
      </p>
      {r.error && (
        <p role="alert" className={styles.error}>
          {r.error}
        </p>
      )}

      {r.proposals && r.proposals.length > 0 && (
        <fieldset className={styles.proposals}>
          <legend>Suggested requirements</legend>
          <p className={styles.muted}>
            Suggested by AI. These are not saved until you select them and choose Save.
          </p>
          <ul className={styles.requirementList}>
            {r.proposals.map((p) => (
              <li key={p.name}>
                <label>
                  <input
                    type="checkbox"
                    checked={p.selected}
                    disabled={p.alreadySaved || r.saving}
                    onChange={() => r.toggle(p.name)}
                  />
                  {p.name}
                </label>{" "}
                <select
                  aria-label={`Importance for ${p.name}`}
                  value={p.importance}
                  disabled={p.alreadySaved || r.saving}
                  onChange={(e) => r.setImportance(p.name, e.target.value as typeof p.importance)}
                >
                  <option value="required">required</option>
                  <option value="preferred">preferred</option>
                </select>
                {p.alreadySaved && <span className={styles.muted}> Already saved</span>}
                {p.sourceQuote && <q className={styles.muted}>{p.sourceQuote}</q>}
              </li>
            ))}
          </ul>
          {r.ignored > 0 && (
            <p className={styles.muted}>
              {r.ignored} suggestion{r.ignored === 1 ? " was" : "s were"} ignored because{" "}
              {r.ignored === 1 ? "it was" : "they were"} not found in the job description.
            </p>
          )}
          <div className={styles.actions}>
            <button type="button" disabled={selectedCount === 0 || r.saving} onClick={r.save}>
              Save selected requirements
            </button>
            <button type="button" disabled={r.saving} onClick={r.dismiss}>
              Dismiss suggestions
            </button>
          </div>
        </fieldset>
      )}
    </section>
  );
}

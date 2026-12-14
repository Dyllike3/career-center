"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { TargetJob } from "@/lib/contracts";
import { JOB_LIMITS } from "@/lib/jobs";
import { RequirementsPanel } from "./RequirementsPanel";
import { useJobs, type JobFields } from "./useJobs";
import styles from "./page.module.css";

const EMPTY: JobFields = { title: "", company: "", url: "", description: "" };

function toFields(job: TargetJob): JobFields {
  return {
    title: job.title,
    company: job.company ?? "",
    url: job.url ?? "",
    description: job.description ?? "",
  };
}

export default function JobsPage() {
  const { jobs, loaded, loadError, retryLoad, add, update, remove, replaceJob } = useJobs();
  const [form, setForm] = useState<JobFields>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [focusTick, setFocusTick] = useState(0);
  const titleRef = useRef<HTMLInputElement>(null);

  const editing = editingId !== null;
  const set = (key: keyof JobFields) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  // The fieldset is disabled while saving, which drops keyboard focus. Put it back on the
  // title once the form is enabled again (after the state update has rendered).
  useEffect(() => {
    if (focusTick > 0) titleRef.current?.focus();
  }, [focusTick]);

  function reset() {
    setForm(EMPTY);
    setEditingId(null);
    setFormError(null);
    setFieldErrors({});
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    setStatus("");
    const wasEditing = editingId !== null;
    const result = editingId ? await update(editingId, form) : await add(form);
    setSaving(false);
    if (result.ok) {
      reset();
      setStatus(wasEditing ? "Changes saved." : "Job added.");
    } else if (result.gone) {
      reset();
      setStatus(result.message);
    } else {
      // The user's input stays on screen.
      setFormError(result.message);
      setFieldErrors(result.fields ?? {});
    }
    setFocusTick((n) => n + 1);
  }

  async function confirmDelete(id: string) {
    if (deletingId) return; // a second click while the request runs must not send another
    setDeletingId(id);
    setDeleteError(null);
    const result = await remove(id);
    setDeletingId(null);
    setConfirmingId(null);
    if (!result.ok) {
      setDeleteError(result.message);
      return;
    }
    setStatus("Job deleted.");
    if (editingId === id) reset();
  }

  const fieldProps = (field: keyof JobFields) => ({
    "aria-invalid": fieldErrors[field] ? true : undefined,
    "aria-describedby": fieldErrors[field] ? `job-${field}-error` : undefined,
  });
  const fieldError = (field: keyof JobFields) =>
    fieldErrors[field] ? (
      <p id={`job-${field}-error`} className={styles.error}>
        {fieldErrors[field]}
      </p>
    ) : null;

  return (
    <div className={styles.page}>
      <header>
        <p>
          <Link href="/">← Career Center</Link>
        </p>
        <h1>Job Center</h1>
        <p className={styles.muted}>
          Save the jobs you are aiming for. Requirements and gap analysis build on these.
        </p>
      </header>

      <p role="status" aria-live="polite" className={styles.muted}>
        {status}
      </p>

      <section aria-labelledby="form-heading">
        <h2 id="form-heading">{editing ? "Edit job" : "Add a job"}</h2>
        <form className={styles.form} onSubmit={submit} noValidate>
          <fieldset disabled={!loaded || saving} className={styles.fieldset}>
            <div className={styles.field}>
              <label htmlFor="job-title">Job title</label>
              <input
                id="job-title"
                ref={titleRef}
                value={form.title}
                maxLength={JOB_LIMITS.maxTitle}
                onChange={(e) => set("title")(e.target.value)}
                placeholder="e.g. Frontend Engineer"
                {...fieldProps("title")}
              />
              {fieldError("title")}
            </div>
            <div className={styles.field}>
              <label htmlFor="job-company">Company</label>
              <input
                id="job-company"
                value={form.company}
                maxLength={JOB_LIMITS.maxCompany}
                onChange={(e) => set("company")(e.target.value)}
                {...fieldProps("company")}
              />
              {fieldError("company")}
            </div>
            <div className={styles.field}>
              <label htmlFor="job-url">Job URL</label>
              <input
                id="job-url"
                value={form.url}
                onChange={(e) => set("url")(e.target.value)}
                placeholder="https://"
                {...fieldProps("url")}
              />
              {fieldError("url")}
            </div>
            <div className={styles.field}>
              <label htmlFor="job-description">Job description</label>
              <textarea
                id="job-description"
                rows={8}
                value={form.description}
                onChange={(e) => set("description")(e.target.value)}
                placeholder="Paste the posting text. It is stored as plain text."
                {...fieldProps("description")}
              />
              {fieldError("description")}
            </div>
            {formError && (
              <p role="alert" className={styles.error}>
                {formError}
              </p>
            )}
            <div className={styles.actions}>
              <button type="submit">{editing ? "Save changes" : "Add job"}</button>
              {editing && (
                <button type="button" onClick={reset}>
                  Cancel editing
                </button>
              )}
            </div>
          </fieldset>
        </form>
      </section>

      <section aria-labelledby="jobs-heading">
        <h2 id="jobs-heading">Your jobs</h2>
        {loadError && (
          <div role="alert" className={styles.error}>
            <p>{loadError}</p>
            {!loaded && (
              <button type="button" onClick={retryLoad}>
                Retry loading
              </button>
            )}
          </div>
        )}
        {deleteError && (
          <p role="alert" className={styles.error}>
            {deleteError}
          </p>
        )}
        {loaded && jobs.length === 0 && <p className={styles.muted}>No target jobs yet.</p>}
        <ul className={styles.list}>
          {jobs.map((job) => (
            <li key={job.id} className={styles.job} aria-labelledby={`job-${job.id}-title`}>
              <h3 id={`job-${job.id}-title`}>{job.title}</h3>
              {job.company && <span>{job.company}</span>}
              {job.url && (
                <a href={job.url} target="_blank" rel="noopener noreferrer">
                  View posting
                </a>
              )}
              {job.description && (
                <details>
                  <summary>Show description</summary>
                  <pre className={styles.description}>{job.description}</pre>
                </details>
              )}
              <RequirementsPanel job={job} onJobChange={replaceJob} />
              {confirmingId === job.id ? (
                <div className={styles.actions}>
                  <span>Delete this job?</span>
                  <button
                    type="button"
                    disabled={deletingId !== null}
                    onClick={() => confirmDelete(job.id)}
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    disabled={deletingId !== null}
                    onClick={() => setConfirmingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className={styles.actions}>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(job.id);
                      setForm(toFields(job));
                      setFormError(null);
                      setFieldErrors({});
                    }}
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => setConfirmingId(job.id)}>
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

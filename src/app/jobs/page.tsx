"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { TargetJob } from "@/lib/contracts";
import { JOB_LIMITS } from "@/lib/jobs";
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
  const { jobs, loaded, loadError, add, update, remove } = useJobs();
  const [form, setForm] = useState<JobFields>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const editing = editingId !== null;
  const set = (key: keyof JobFields) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  function reset() {
    setForm(EMPTY);
    setEditingId(null);
    setFormError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const result = editingId ? await update(editingId, form) : await add(form);
    setSaving(false);
    if (result.ok) reset();
    else setFormError(result.message); // the user's input stays on screen
  }

  async function confirmDelete(id: string) {
    setDeleteError(null);
    const result = await remove(id);
    setConfirmingId(null);
    if (!result.ok) setDeleteError(result.message);
    if (result.ok && editingId === id) reset();
  }

  return (
    <div className={styles.page}>
      <header>
        <p>
          <Link href="/">← Career Center</Link>
        </p>
        <h1>Job Center</h1>
        <p className={styles.muted}>
          Save the jobs you are aiming for. Requirements and gap analysis build
          on these.
        </p>
      </header>

      <section aria-labelledby="form-heading">
        <h2 id="form-heading">{editing ? "Edit job" : "Add a job"}</h2>
        <form className={styles.form} onSubmit={submit} noValidate>
          <fieldset disabled={!loaded || saving} className={styles.fieldset}>
            <div className={styles.field}>
              <label htmlFor="job-title">Job title</label>
              <input
                id="job-title"
                value={form.title}
                maxLength={JOB_LIMITS.maxTitle}
                onChange={(e) => set("title")(e.target.value)}
                placeholder="e.g. Frontend Engineer"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="job-company">Company</label>
              <input
                id="job-company"
                value={form.company}
                maxLength={JOB_LIMITS.maxCompany}
                onChange={(e) => set("company")(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="job-url">Job URL</label>
              <input
                id="job-url"
                value={form.url}
                onChange={(e) => set("url")(e.target.value)}
                placeholder="https://"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="job-description">Job description</label>
              <textarea
                id="job-description"
                rows={8}
                value={form.description}
                onChange={(e) => set("description")(e.target.value)}
                placeholder="Paste the posting text. It is stored as plain text."
              />
            </div>
            {formError && (
              <p role="alert" className={styles.error}>
                {formError}
              </p>
            )}
            <div className={styles.actions}>
              <button type="submit">
                {editing ? "Save changes" : "Add job"}
              </button>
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
          <p role="alert" className={styles.error}>
            {loadError}
          </p>
        )}
        {deleteError && (
          <p role="alert" className={styles.error}>
            {deleteError}
          </p>
        )}
        {loaded && jobs.length === 0 && (
          <p className={styles.muted}>No target jobs yet.</p>
        )}
        <ul className={styles.list}>
          {jobs.map((job) => (
            <li key={job.id} className={styles.job} aria-label={job.title}>
              <h3>{job.title}</h3>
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
              {confirmingId === job.id ? (
                <div className={styles.actions}>
                  <span>Delete this job?</span>
                  <button type="button" onClick={() => confirmDelete(job.id)}>
                    Confirm delete
                  </button>
                  <button type="button" onClick={() => setConfirmingId(null)}>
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

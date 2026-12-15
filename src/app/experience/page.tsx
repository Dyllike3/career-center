"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Experience, Project } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";
import styles from "./page.module.css";

type ApiResult<T> =
  { ok: true; data: T } | { ok: false; message: string; fields?: Record<string, string> };

async function api<T>(
  url: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      ...(body !== undefined
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
        : {}),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: json.data as T };
    if (res.status === 401)
      return { ok: false, message: "Your session has expired. Please sign in again." };
    return {
      ok: false,
      message: json?.error?.message ?? "Something went wrong. Please try again.",
      fields: json?.error?.fields,
    };
  } catch {
    return { ok: false, message: "Could not reach the server. Please try again." };
  }
}

const EMPTY_EXPERIENCE = {
  title: "",
  organization: "",
  startDate: "",
  endDate: "",
  description: "",
};
const EMPTY_PROJECT = { name: "", description: "", url: "", skillNames: [] as string[] };

function period(e: Experience): string | null {
  if (!e.startDate && !e.endDate) return null;
  return `${e.startDate ?? "?"} – ${e.endDate ?? "present"}`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className={styles.error}>
      {message}
    </p>
  ) : null;
}

/** aria-invalid + aria-describedby for an input whose error renders as FieldError (A11Y-1). */
function describedBy(errorId: string, message?: string, hintId?: string) {
  const ids = [hintId, message ? errorId : undefined].filter(Boolean).join(" ");
  return {
    "aria-invalid": message ? true : undefined,
    "aria-describedby": ids || undefined,
  } as const;
}

function ExperienceSection() {
  const [items, setItems] = useState<Experience[] | null>(null);
  const [form, setForm] = useState(EMPTY_EXPERIENCE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api<{ experiences: Experience[] }>("/api/experiences", "GET").then((r) => {
      if (cancelled) return;
      if (r.ok) setItems(r.data.experiences);
      else setError(r.message);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function reset() {
    setForm(EMPTY_EXPERIENCE);
    setEditingId(null);
    setFields({});
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    const result = editingId
      ? await api<Experience>(`/api/experiences/${encodeURIComponent(editingId)}`, "PUT", form)
      : await api<Experience>("/api/experiences", "POST", form);
    setBusy(false);
    if (!result.ok) {
      setError(result.fields ? null : result.message);
      setFields(result.fields ?? {});
      return;
    }
    setItems((current) =>
      editingId
        ? (current ?? []).map((e) => (e.id === editingId ? result.data : e))
        : [...(current ?? []), result.data],
    );
    reset();
  }

  function startEdit(e: Experience) {
    setEditingId(e.id);
    setFields({});
    setForm({
      title: e.title,
      organization: e.organization,
      startDate: e.startDate ?? "",
      endDate: e.endDate ?? "",
      description: e.description ?? "",
    });
  }

  async function onDelete(e: Experience) {
    if (!window.confirm(`Delete experience "${e.title}"? This cannot be undone.`)) return;
    setError(null);
    const result = await api<{ id: string }>(
      `/api/experiences/${encodeURIComponent(e.id)}`,
      "DELETE",
    );
    if (!result.ok) return setError(result.message);
    setItems((current) => (current ?? []).filter((x) => x.id !== e.id));
    if (editingId === e.id) reset();
  }

  const formName = editingId ? "Edit experience" : "Add experience";

  return (
    <section aria-labelledby="experience-heading" className={styles.section}>
      <h2 id="experience-heading">Experience</h2>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {items === null && !error && <p className={styles.muted}>Loading…</p>}
      {items?.length === 0 && <p className={styles.muted}>No experience added yet.</p>}
      {items && items.length > 0 && (
        <ul className={styles.list}>
          {items.map((e) => (
            <li
              key={e.id}
              aria-label={`Experience: ${e.title}, ${e.organization}`}
              className={styles.item}
            >
              <h3>
                {e.title} · {e.organization}
              </h3>
              {period(e) && <p className={styles.muted}>{period(e)}</p>}
              {e.description && <p>{e.description}</p>}
              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => startEdit(e)}
                  aria-label={`Edit experience: ${e.title}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(e)}
                  aria-label={`Delete experience: ${e.title}`}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form aria-label={formName} onSubmit={onSubmit} className={styles.form} noValidate>
        <h3>{formName}</h3>
        <label htmlFor="exp-title">Job title</label>
        <input
          id="exp-title"
          {...describedBy("exp-title-error", fields.title)}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <FieldError id="exp-title-error" message={fields.title} />
        <label htmlFor="exp-org">Organization</label>
        <input
          id="exp-org"
          {...describedBy("exp-org-error", fields.organization)}
          value={form.organization}
          onChange={(e) => setForm({ ...form, organization: e.target.value })}
        />
        <FieldError id="exp-org-error" message={fields.organization} />
        <div className={styles.row}>
          <div>
            <label htmlFor="exp-start">Start date</label>
            <input
              id="exp-start"
              {...describedBy("exp-start-error", fields.startDate)}
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <FieldError id="exp-start-error" message={fields.startDate} />
          </div>
          <div>
            <label htmlFor="exp-end">End date</label>
            <input
              id="exp-end"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              {...describedBy("exp-end-error", fields.endDate, "exp-end-hint")}
            />
            <p id="exp-end-hint" className={styles.muted}>
              Leave empty if you are still there.
            </p>
            <FieldError id="exp-end-error" message={fields.endDate} />
          </div>
        </div>
        <label htmlFor="exp-desc">Experience description</label>
        <textarea
          id="exp-desc"
          {...describedBy("exp-desc-error", fields.description)}
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <FieldError id="exp-desc-error" message={fields.description} />
        <div className={styles.actions}>
          <button type="submit" disabled={busy}>
            {editingId ? "Save experience" : "Add experience"}
          </button>
          {editingId && (
            <button type="button" onClick={reset}>
              Cancel editing
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function ProjectSection() {
  const [items, setItems] = useState<Project[] | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillsFailed, setSkillsFailed] = useState(false);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api<{ projects: Project[] }>("/api/projects", "GET"),
      api<Profile>("/api/profile", "GET"),
    ]).then(([projects, profile]) => {
      if (cancelled) return;
      if (projects.ok) setItems(projects.data.projects);
      else setError(projects.message);
      if (profile.ok) setSkills(profile.data.skills.map((s) => s.name));
      else setSkillsFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function reset() {
    setForm(EMPTY_PROJECT);
    setEditingId(null);
    setFields({});
  }

  function toggleSkill(name: string, checked: boolean) {
    setForm((f) => ({
      ...f,
      skillNames: checked ? [...f.skillNames, name] : f.skillNames.filter((n) => n !== name),
    }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    const result = editingId
      ? await api<Project>(`/api/projects/${encodeURIComponent(editingId)}`, "PUT", form)
      : await api<Project>("/api/projects", "POST", form);
    setBusy(false);
    if (!result.ok) {
      setError(result.fields ? null : result.message);
      setFields(result.fields ?? {});
      return;
    }
    setItems((current) =>
      editingId
        ? (current ?? []).map((p) => (p.id === editingId ? result.data : p))
        : [...(current ?? []), result.data],
    );
    reset();
  }

  function startEdit(p: Project) {
    setEditingId(p.id);
    setFields({});
    setForm({
      name: p.name,
      description: p.description ?? "",
      url: p.url ?? "",
      skillNames: [...p.skillNames],
    });
  }

  async function onDelete(p: Project) {
    if (!window.confirm(`Delete project "${p.name}"? This cannot be undone.`)) return;
    setError(null);
    const result = await api<{ id: string }>(`/api/projects/${encodeURIComponent(p.id)}`, "DELETE");
    if (!result.ok) return setError(result.message);
    setItems((current) => (current ?? []).filter((x) => x.id !== p.id));
    if (editingId === p.id) reset();
  }

  // Skills already linked but no longer in the profile stay visible so they can be unticked.
  const skillOptions = [...skills, ...form.skillNames.filter((n) => !skills.includes(n))];
  const formName = editingId ? "Edit project" : "Add project";

  return (
    <section aria-labelledby="projects-heading" className={styles.section}>
      <h2 id="projects-heading">Projects</h2>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {items === null && !error && <p className={styles.muted}>Loading…</p>}
      {items?.length === 0 && <p className={styles.muted}>No projects added yet.</p>}
      {items && items.length > 0 && (
        <ul className={styles.list}>
          {items.map((p) => (
            <li key={p.id} aria-label={`Project: ${p.name}`} className={styles.item}>
              <h3>{p.name}</h3>
              {p.description && <p>{p.description}</p>}
              {p.url && (
                <p>
                  <a href={p.url} target="_blank" rel="noopener noreferrer">
                    {p.url}
                  </a>
                </p>
              )}
              {p.skillNames.length > 0 && (
                <p className={styles.muted}>Skills: {p.skillNames.join(", ")}</p>
              )}
              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  aria-label={`Edit project: ${p.name}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(p)}
                  aria-label={`Delete project: ${p.name}`}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form aria-label={formName} onSubmit={onSubmit} className={styles.form} noValidate>
        <h3>{formName}</h3>
        <label htmlFor="proj-name">Project name</label>
        <input
          id="proj-name"
          {...describedBy("proj-name-error", fields.name)}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <FieldError id="proj-name-error" message={fields.name} />
        <label htmlFor="proj-desc">Project description</label>
        <textarea
          id="proj-desc"
          {...describedBy("proj-desc-error", fields.description)}
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <FieldError id="proj-desc-error" message={fields.description} />
        <label htmlFor="proj-url">Project link</label>
        <input
          id="proj-url"
          {...describedBy("proj-url-error", fields.url)}
          type="url"
          placeholder="https://…"
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
        />
        <FieldError id="proj-url-error" message={fields.url} />
        <fieldset
          className={styles.skills}
          aria-describedby={fields.skillNames ? "proj-skills-error" : undefined}
        >
          <legend>Skills this project shows</legend>
          <p className={styles.muted}>
            Linking a skill records where you used it; it does not change its status. Add evidence
            on your <Link href="/profile">Career Profile</Link> to mark a skill Demonstrated.
          </p>
          {skillsFailed && (
            <p className={styles.error}>
              Could not load your skills. Reload the page to link skills.
            </p>
          )}
          {!skillsFailed && skillOptions.length === 0 && (
            <p className={styles.muted}>Add skills to your profile to link them here.</p>
          )}
          {skillOptions.map((name) => (
            <label key={name} className={styles.check}>
              <input
                type="checkbox"
                checked={form.skillNames.includes(name)}
                onChange={(e) => toggleSkill(name, e.target.checked)}
              />{" "}
              {name}
            </label>
          ))}
          <FieldError id="proj-skills-error" message={fields.skillNames} />
        </fieldset>
        <div className={styles.actions}>
          <button type="submit" disabled={busy}>
            {editingId ? "Save project" : "Add project"}
          </button>
          {editingId && (
            <button type="button" onClick={reset}>
              Cancel project edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export default function ExperiencePage() {
  return (
    <main className={styles.page}>
      <header>
        <h1>Experience &amp; Projects</h1>
        <p className={styles.muted}>
          Record where you worked and what you built. This is context for your skills; it never
          changes a skill&apos;s status on its own.
        </p>
      </header>
      <ExperienceSection />
      <ProjectSection />
    </main>
  );
}

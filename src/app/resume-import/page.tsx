"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { STATUS_LABELS } from "@/lib/profile";
import {
  RESUME_LIMITS,
  type AcceptedSkill,
  type ProposedStatus,
  type ResumeExtraction,
} from "@/lib/resumeImport";
import styles from "./page.module.css";

const MAX_CHARS = RESUME_LIMITS.maxChars;

/** Statuses a resume may support. "Confirmed gap" is deliberately absent. */
const STATUS_OPTIONS: ProposedStatus[] = ["demonstrated", "self-reported", "unknown"];

interface Row {
  key: number;
  proposedName: string;
  selected: boolean;
  name: string;
  status: ProposedStatus;
  evidence: string;
  alreadyInProfile: boolean;
}

async function postJson(
  url: string,
  body: unknown,
): Promise<{ ok: boolean; data?: unknown; message?: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: json.data };
    if (res.status === 401)
      return { ok: false, message: "Your session has expired. Please sign in again." };
    return {
      ok: false,
      message: json?.error?.message ?? "Something went wrong. Please try again.",
    };
  } catch {
    return { ok: false, message: "Could not reach the server. Please try again." };
  }
}

export default function ResumeImportPage() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [rejected, setRejected] = useState<ResumeExtraction["rejected"]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const tooLong = text.length > MAX_CHARS;

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!/\.(txt|md)$/i.test(file.name)) {
      setError("Only .txt and .md files can be loaded. For PDF or Word, copy and paste the text.");
      return;
    }
    try {
      setText(await file.text());
    } catch {
      setError("Could not read that file. Please paste the text instead.");
    }
  }

  async function onExtract(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (text.trim() === "") {
      setError("Paste your resume text first.");
      return;
    }
    if (tooLong) {
      setError(
        `Resume text is ${text.length.toLocaleString("en-US")} characters; the limit is ${MAX_CHARS.toLocaleString("en-US")}. Shorten it and try again.`,
      );
      return;
    }
    setBusy(true);
    const result = await postJson("/api/resume-import/extract", { text });
    setBusy(false);
    if (!result.ok) {
      setError(result.message ?? null);
      return;
    }
    const extraction = result.data as ResumeExtraction;
    setRows(
      extraction.skills.map((s, i) => ({
        key: i,
        proposedName: s.name,
        // Opt-in: nothing is ticked for the user. A planted, verbatim-quoted claim in an
        // untrusted resume must be chosen deliberately, as in Job Center (review S1).
        selected: false,
        name: s.name,
        status: s.suggestedStatus,
        evidence: s.evidenceQuote ?? "",
        alreadyInProfile: s.alreadyInProfile,
      })),
    );
    setRejected(extraction.rejected);
  }

  function updateRow(key: number, change: Partial<Row>) {
    setRows((current) => current?.map((r) => (r.key === key ? { ...r, ...change } : r)) ?? null);
  }

  async function onAccept() {
    setError(null);
    setNotice(null);
    const chosen = (rows ?? []).filter((r) => r.selected);
    if (chosen.length === 0) {
      setError("Tick at least one skill to add.");
      return;
    }
    const missingEvidence = chosen.find(
      (r) => r.status === "demonstrated" && r.evidence.trim() === "",
    );
    if (missingEvidence) {
      setError(
        `${missingEvidence.name || missingEvidence.proposedName}: Demonstrated needs evidence. Add a quote or choose another status.`,
      );
      return;
    }
    const skills: AcceptedSkill[] = chosen.map((r) => {
      const evidenceText = r.evidence.trim();
      return evidenceText
        ? { name: r.name.trim(), status: r.status, evidenceText }
        : { name: r.name.trim(), status: r.status };
    });
    setBusy(true);
    const result = await postJson("/api/resume-import/accept", { skills });
    setBusy(false);
    if (!result.ok) {
      setError(result.message ?? null);
      return;
    }
    const { added, skipped } = result.data as { added: string[]; skipped: string[] };
    const parts = [`Added ${added.length} skill${added.length === 1 ? "" : "s"} to your profile.`];
    if (skipped.length > 0) parts.push(`Skipped (already in your profile): ${skipped.join(", ")}.`);
    setNotice(parts.join(" "));
    setRows(
      (current) =>
        current?.map((r) => (r.selected ? { ...r, selected: false, alreadyInProfile: true } : r)) ??
        null,
    );
  }

  return (
    <main className={styles.page}>
      <header>
        <h1>Resume Import</h1>
        <p className={styles.muted}>
          Paste the text of your resume. The AI suggests skills; nothing is saved until you review
          the suggestions and choose which to add. Your resume is treated as data only.
        </p>
      </header>

      <form onSubmit={onExtract} className={styles.form}>
        <label htmlFor="resume-file">Load a .txt or .md file (optional)</label>
        <input
          id="resume-file"
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          onChange={onFile}
        />
        <label htmlFor="resume-text">Resume text</label>
        <textarea
          id="resume-text"
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-describedby="resume-count"
        />
        <p id="resume-count" className={tooLong ? styles.error : styles.muted}>
          {text.length.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")} characters
        </p>
        <p className={styles.muted}>
          When real AI is enabled, your submitted text is processed by OpenAI. Remove personal
          identifiers and confidential information before extracting.
        </p>
        <button type="submit" disabled={busy}>
          Extract skills
        </button>
      </form>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice} <Link href="/profile">Open your profile</Link>
        </p>
      )}

      {rows && (
        <section aria-labelledby="proposals-heading">
          <h2 id="proposals-heading">Suggested skills</h2>
          {rows.length > 0 && (
            <p className={styles.muted}>
              Nothing is selected for you. Tick each skill you want to add, check its status and
              evidence, then choose Add.
            </p>
          )}
          {rows.length === 0 && <p className={styles.muted}>No skills were found in this text.</p>}
          {rows.map((r) => (
            <fieldset
              key={r.key}
              className={styles.proposal}
              aria-label={`Proposed skill: ${r.proposedName}`}
            >
              <label className={styles.inline}>
                <input
                  type="checkbox"
                  checked={r.selected}
                  onChange={(e) => updateRow(r.key, { selected: e.target.checked })}
                />{" "}
                Add {r.proposedName}
              </label>
              {r.alreadyInProfile && (
                <p className={styles.muted}>Already in your profile; it will not be changed.</p>
              )}
              <label htmlFor={`name-${r.key}`}>Skill name</label>
              <input
                id={`name-${r.key}`}
                value={r.name}
                maxLength={100}
                onChange={(e) => updateRow(r.key, { name: e.target.value })}
              />
              <label htmlFor={`status-${r.key}`}>Status</label>
              <select
                id={`status-${r.key}`}
                value={r.status}
                onChange={(e) => updateRow(r.key, { status: e.target.value as ProposedStatus })}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              <label htmlFor={`evidence-${r.key}`}>Evidence</label>
              <textarea
                id={`evidence-${r.key}`}
                rows={2}
                maxLength={1000}
                value={r.evidence}
                onChange={(e) => updateRow(r.key, { evidence: e.target.value })}
              />
            </fieldset>
          ))}
          {rows.length > 0 && (
            <button type="button" onClick={onAccept} disabled={busy}>
              Add selected skills to profile
            </button>
          )}
        </section>
      )}

      {rejected.length > 0 && (
        <section aria-labelledby="rejected-heading">
          <h2 id="rejected-heading">Not added</h2>
          <ul>
            {rejected.map((r, i) => (
              <li key={i}>
                {r.name}: {r.reason}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

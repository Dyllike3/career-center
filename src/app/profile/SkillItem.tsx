"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { STATUS_LABELS, type Skill, type SkillStatus } from "@/lib/profile";
import { evidenceTextError, evidenceUrlError } from "@/lib/profileRules";
import { StatusSelect } from "./StatusSelect";
import styles from "./page.module.css";

interface Props {
  skill: Skill;
  onUpdate: (input: { name: string; status: SkillStatus }) => string | null;
  onRemove: () => void;
  onAddEvidence: (input: { text: string; url: string }) => string | null;
  onRemoveEvidence: (evidenceId: string) => void;
  /** Reports whether this skill has an edit that is typed but not saved. */
  onDraftChange?: (skillId: string, dirty: boolean) => void;
}

export function SkillItem({
  skill,
  onUpdate,
  onRemove,
  onAddEvidence,
  onRemoveEvidence,
  onDraftChange,
}: Props) {
  const uid = useId();
  const headingId = `${uid}-heading`;

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(skill.name);
  const [editStatus, setEditStatus] = useState<SkillStatus>(skill.status);
  const [editError, setEditError] = useState<string | null>(null);

  const [evText, setEvText] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [evError, setEvError] = useState<string | null>(null);
  // Which field the shown error is about, fixed at submit time so the marking
  // stays while the message is on screen (review R7).
  const [evInvalid, setEvInvalid] = useState({ text: false, url: false });
  const evErrorId = `${uid}-ev-error`;
  const evTextInvalid = evError !== null && evInvalid.text;

  // An open edit form whose values differ from the stored skill, or evidence
  // typed but not added, would be lost if the user left the page now
  // (PR #34 review: internal navigation).
  const editDirty = editing && (editName !== skill.name || editStatus !== skill.status);
  const dirty = editDirty || evText.trim() !== "" || evUrl.trim() !== "";
  const skillId = skill.id;
  useEffect(() => {
    if (!onDraftChange) return;
    onDraftChange(skillId, dirty);
    return () => onDraftChange(skillId, false);
  }, [onDraftChange, skillId, dirty]);
  const evUrlInvalid = evError !== null && evInvalid.url;

  function startEdit() {
    setEditName(skill.name);
    setEditStatus(skill.status);
    setEditError(null);
    setEditing(true);
  }

  function submitEdit(e: FormEvent) {
    e.preventDefault();
    const error = onUpdate({ name: editName, status: editStatus });
    setEditError(error);
    if (!error) setEditing(false);
  }

  function submitEvidence(e: FormEvent) {
    e.preventDefault();
    const error = onAddEvidence({ text: evText, url: evUrl });
    setEvError(error);
    setEvInvalid({
      text: error !== null && evidenceTextError(evText.trim()) !== null,
      url: error !== null && evidenceUrlError(evUrl.trim()) !== null,
    });
    if (!error) {
      setEvText("");
      setEvUrl("");
    }
  }

  return (
    <li className={styles.skill} aria-labelledby={headingId}>
      <div className={styles.skillHeader}>
        <h3 id={headingId}>{skill.name}</h3>
        <span
          className={`${styles.badge} ${styles[`status-${skill.status}`]}`}
          data-status={skill.status}
        >
          {STATUS_LABELS[skill.status]}
        </span>
      </div>

      {editing ? (
        <form className={styles.form} onSubmit={submitEdit} noValidate>
          <div className={styles.field}>
            <label htmlFor={`${uid}-name`}>Skill name</label>
            <input
              id={`${uid}-name`}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={`${uid}-status`}>Status</label>
            <StatusSelect
              id={`${uid}-status`}
              value={editStatus}
              onChange={setEditStatus}
              hasEvidence={skill.evidence.length > 0}
            />
          </div>
          {editError && (
            <p role="alert" className={styles.error}>
              {editError}
            </p>
          )}
          <div className={styles.actions}>
            <button type="submit">Save</button>
            <button type="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className={styles.actions}>
          <button type="button" onClick={startEdit} aria-label={`Edit ${skill.name}`}>
            Edit
          </button>
          <button type="button" onClick={onRemove} aria-label={`Remove ${skill.name}`}>
            Remove
          </button>
        </div>
      )}

      <section aria-label={`Evidence for ${skill.name}`}>
        <h4>Evidence</h4>
        {skill.evidence.length === 0 ? (
          <p className={styles.muted}>No evidence yet.</p>
        ) : (
          <ul className={styles.evidenceList}>
            {skill.evidence.map((ev) => (
              <li key={ev.id}>
                <span>
                  {ev.text}
                  {ev.url && (
                    <>
                      {" — "}
                      <a href={ev.url} target="_blank" rel="noreferrer">
                        {ev.url}
                      </a>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveEvidence(ev.id)}
                  aria-label={`Remove evidence: ${ev.text}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className={styles.form} onSubmit={submitEvidence} noValidate>
          <div className={styles.field}>
            <label htmlFor={`${uid}-ev-text`}>Evidence description</label>
            <input
              id={`${uid}-ev-text`}
              value={evText}
              onChange={(e) => setEvText(e.target.value)}
              placeholder="e.g. Built Career Center in TypeScript"
              aria-invalid={evTextInvalid || undefined}
              aria-describedby={evTextInvalid ? evErrorId : undefined}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={`${uid}-ev-url`}>Link (optional)</label>
            <input
              id={`${uid}-ev-url`}
              type="url"
              value={evUrl}
              onChange={(e) => setEvUrl(e.target.value)}
              placeholder="https://…"
              aria-invalid={evUrlInvalid || undefined}
              aria-describedby={evUrlInvalid ? evErrorId : undefined}
            />
          </div>
          {evError && (
            <p id={evErrorId} role="alert" className={styles.error}>
              {evError}
            </p>
          )}
          <div className={styles.actions}>
            <button type="submit">Add evidence</button>
          </div>
        </form>
      </section>
    </li>
  );
}

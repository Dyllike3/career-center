"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import {
  addEvidence,
  addSkill,
  removeEvidence,
  removeSkill,
  SKILL_STATUSES,
  STATUS_LABELS,
  STATUS_WITHOUT_EVIDENCE,
  updateSkill,
  type Profile,
  type Result,
  type SkillStatus,
} from "@/lib/profile";
import { SkillItem } from "./SkillItem";
import { StatusSelect } from "./StatusSelect";
import { useLeaveGuard } from "./useLeaveGuard";
import { newId, useProfile } from "./useProfile";
import styles from "./page.module.css";

const STATUS_DESCRIPTIONS: Record<SkillStatus, string> = {
  demonstrated: "backed by at least one evidence item.",
  "self-reported": "you say you have it; no evidence recorded yet.",
  "confirmed-gap": "you have explicitly confirmed you lack it.",
  unknown: "not assessed yet.",
};

const DRAFT_PROMPT = "You have an edit that is not saved yet. Leave this page and discard it?";
const FAILED_SAVE_PROMPT = "Your latest changes are not saved yet. Leave this page anyway?";

export default function ProfilePage() {
  const { profile, loaded, error: storageError, unsaved, save, retry } = useProfile();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<SkillStatus>("unknown");
  const [addError, setAddError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ReadonlySet<string>>(() => new Set());
  const setDraft = useCallback((skillId: string, dirty: boolean) => {
    setDrafts((current) => {
      if (current.has(skillId) === dirty) return current;
      const next = new Set(current);
      if (dirty) next.add(skillId);
      else next.delete(skillId);
      return next;
    });
  }, []);
  const hasDraft = drafts.size > 0 || name.trim() !== "";
  // A save still in flight continues after client navigation, so only a failed
  // save or a typed draft needs to stop an internal link.
  const saveFailed = unsaved && storageError !== null;
  useLeaveGuard({
    unload: unsaved || hasDraft,
    navigate: hasDraft ? DRAFT_PROMPT : saveFailed ? FAILED_SAVE_PROMPT : null,
  });

  /** Apply a domain result; returns an error message or null. */
  function apply(result: Result<Profile>): string | null {
    if (!result.ok) return result.error;
    setNotice(null);
    save(result.value);
    return null;
  }

  function submitSkill(e: FormEvent) {
    e.preventDefault();
    const error = apply(addSkill(profile, { name, status }, newId()));
    setAddError(error);
    if (!error) {
      setName("");
      setStatus("unknown");
    }
  }

  function removeSkillPrompt(skill: { name: string; evidence: unknown[] }) {
    const n = skill.evidence.length;
    const evidence = n === 0 ? "" : ` and its ${n} evidence item${n === 1 ? "" : "s"}`;
    return `Remove "${skill.name}"${evidence}? This cannot be undone.`;
  }

  function handleRemoveEvidence(skillId: string, evidenceId: string) {
    const skill = profile.skills.find((s) => s.id === skillId);
    const result = removeEvidence(profile, skillId, evidenceId);
    save(result.profile);
    setNotice(
      result.downgradedFrom && skill
        ? `"${skill.name}" is no longer ${STATUS_LABELS[result.downgradedFrom]} because its last evidence item was removed. It is now ${STATUS_LABELS[STATUS_WITHOUT_EVIDENCE]}; add evidence to mark it ${STATUS_LABELS.demonstrated} again.`
        : null,
    );
  }

  return (
    <main className={styles.page}>
      <header>
        <p>
          <Link href="/">← Career Center</Link>
        </p>
        <h1>Career Profile</h1>
        <p className={styles.muted}>
          Record your skills and the evidence behind them. Missing evidence does not imply missing
          ability.
        </p>
      </header>

      <section aria-labelledby="statuses-heading">
        <h2 id="statuses-heading">Statuses</h2>
        <ul className={styles.legend}>
          {SKILL_STATUSES.map((s) => (
            <li key={s}>
              <span className={`${styles.badge} ${styles[`status-${s}`]}`}>{STATUS_LABELS[s]}</span>{" "}
              {STATUS_DESCRIPTIONS[s]}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="add-heading">
        <h2 id="add-heading">Add a skill</h2>
        <form className={styles.form} onSubmit={submitSkill} noValidate>
          <fieldset disabled={!loaded} className={styles.fieldset}>
            <div className={styles.field}>
              <label htmlFor="new-skill-name">Skill name</label>
              <input
                id="new-skill-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. TypeScript"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="new-skill-status">Status</label>
              <StatusSelect
                id="new-skill-status"
                value={status}
                onChange={setStatus}
                hasEvidence={false}
              />
            </div>
            <p className={styles.muted}>
              To mark a skill Demonstrated, add it first, then attach evidence.
            </p>
            {addError && (
              <p role="alert" className={styles.error}>
                {addError}
              </p>
            )}
            <div className={styles.actions}>
              <button type="submit">Add skill</button>
            </div>
          </fieldset>
        </form>
      </section>

      <section aria-labelledby="skills-heading">
        <h2 id="skills-heading">Your skills</h2>
        {storageError && (
          <div role="alert" className={styles.error}>
            <p>{storageError}</p>
            {loaded && (
              <button type="button" onClick={retry}>
                Retry saving
              </button>
            )}
          </div>
        )}
        <p role="status" className={notice ? styles.notice : undefined}>
          {notice}
        </p>
        {!loaded ? (
          <p className={styles.muted}>Loading…</p>
        ) : profile.skills.length === 0 ? (
          <p className={styles.muted}>No skills yet. Add your first skill above.</p>
        ) : (
          <ul className={styles.skills} aria-label="Skills">
            {profile.skills.map((skill) => (
              <SkillItem
                key={skill.id}
                skill={skill}
                onUpdate={(input) => apply(updateSkill(profile, skill.id, input))}
                onRemove={() => {
                  if (!window.confirm(removeSkillPrompt(skill))) return;
                  setNotice(null);
                  save(removeSkill(profile, skill.id));
                }}
                onAddEvidence={(input) => apply(addEvidence(profile, skill.id, input, newId()))}
                onRemoveEvidence={(evidenceId) => handleRemoveEvidence(skill.id, evidenceId)}
                onDraftChange={setDraft}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  addRequirement,
  analyzeGaps,
  CATEGORY_ORDER,
  parseTargetRole,
  removeRequirement,
  serializeTargetRole,
  LEGACY_TARGET_ROLE_STORAGE_KEY,
  setRoleName,
  targetRoleStorageKey,
  type ClassifiedRequirement,
  type TargetRole,
} from "@/lib/gapAnalysis";
import { STATUS_LABELS } from "@/lib/profile";
import { newId, useProfile } from "../profile/useProfile";
import { JobGapAnalysis } from "./JobGapAnalysis";
import { useStoredString } from "../useStoredString";
import shared from "../profile/page.module.css";
import styles from "./page.module.css";

const SAVE_FAILED = "Could not save: browser storage is unavailable.";
const ACCOUNT_FAILED =
  "Could not load your account, so your target role is not shown. Refresh the page to try again.";

/**
 * Id of the signed-in user from the server session, used to keep each
 * account's target role apart in a shared browser (PRIV-1).
 */
function useSignedInUserId(): { id: string | null; failed: boolean } {
  const [state, setState] = useState<{ id: string | null; failed: boolean }>({
    id: null,
    failed: false,
  });
  useEffect(() => {
    let cancelled = false;
    // The old shared value cannot be attributed to anyone: delete it, never show it.
    try {
      window.localStorage.removeItem(LEGACY_TARGET_ROLE_STORAGE_KEY);
    } catch {
      // Storage unavailable: nothing to delete.
    }
    (async () => {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        const body = res.ok ? ((await res.json()) as { data?: { id?: unknown } }) : null;
        const id = typeof body?.data?.id === "string" ? body.data.id : null;
        if (!cancelled) setState(id ? { id, failed: false } : { id: null, failed: true });
      } catch {
        if (!cancelled) setState({ id: null, failed: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

function matchDetail(item: ClassifiedRequirement): string {
  if (!item.match) return "Not in your profile";
  const n = item.match.evidence.length;
  return `Profile: ${STATUS_LABELS[item.match.status]}, ${n} evidence item${n === 1 ? "" : "s"}`;
}

export default function GapAnalysisPage() {
  const { profile, loaded: profileLoaded, error: profileError } = useProfile();
  const account = useSignedInUserId();
  const stored = useStoredString(account.id ? targetRoleStorageKey(account.id) : null);
  const role = useMemo(() => parseTargetRole(stored.raw), [stored.raw]);
  const loaded = profileLoaded && stored.loaded;
  const analysis = useMemo(() => analyzeGaps(role, profile), [role, profile]);

  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  function save(next: TargetRole): boolean {
    const ok = stored.save(serializeTargetRole(next));
    setError(ok ? null : SAVE_FAILED);
    return ok;
  }

  function submitRequirement(e: FormEvent) {
    e.preventDefault();
    const result = addRequirement(role, draft, newId());
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (save(result.value)) setDraft("");
  }

  return (
    <main className={shared.page}>
      <header>
        <p>
          <Link href="/">← Career Center</Link>
        </p>
        <h1>Gap Analysis</h1>
        <p className={shared.muted}>
          Compare a target role&apos;s required skills with your{" "}
          <Link href="/profile">Career Profile</Link>. A skill missing from your profile is unknown,
          not a gap.
        </p>
        {profileError && (
          <p role="alert" className={shared.error}>
            {profileError}
          </p>
        )}
        {account.failed && (
          <p role="alert" className={shared.error}>
            {ACCOUNT_FAILED}
          </p>
        )}
      </header>

      <JobGapAnalysis />

      <section aria-labelledby="role-heading">
        <h2 id="role-heading">Target role</h2>
        <fieldset disabled={!loaded} className={shared.fieldset}>
          <div className={shared.field}>
            <label htmlFor="role-name">Role name</label>
            <input
              id="role-name"
              value={role.name}
              onChange={(e) => save(setRoleName(role, e.target.value))}
              placeholder="e.g. Frontend Engineer"
            />
          </div>
          <form className={shared.form} onSubmit={submitRequirement} noValidate>
            <div className={shared.field}>
              <label htmlFor="new-requirement">Required skill</label>
              <input
                id="new-requirement"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="e.g. TypeScript"
              />
            </div>
            {error && (
              <p role="alert" className={shared.error}>
                {error}
              </p>
            )}
            <div className={shared.actions}>
              <button type="submit">Add requirement</button>
            </div>
          </form>
        </fieldset>
        {role.requirements.length > 0 && (
          <ul className={styles.requirements} aria-label="Requirements">
            {role.requirements.map((r) => (
              <li key={r.id}>
                <span>{r.name}</span>
                <button
                  type="button"
                  onClick={() => save(removeRequirement(role, r.id))}
                  aria-label={`Remove requirement ${r.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="results-heading">
        <h2 id="results-heading">Results</h2>
        {!loaded ? (
          <p className={shared.muted}>Loading…</p>
        ) : (
          <>
            {profile.skills.length === 0 && (
              <p className={shared.notice}>
                Your Career Profile is empty, so every requirement is Unknown. Add skills and
                evidence on the <Link href="/profile">Career Profile</Link> page.
              </p>
            )}
            {role.requirements.length === 0 ? (
              <p className={shared.muted}>
                Add a required skill to see how it matches your profile.
              </p>
            ) : (
              <>
                <ul className={styles.summary} aria-label="Summary">
                  {CATEGORY_ORDER.map((c) => (
                    <li key={c}>
                      <span className={`${shared.badge} ${shared[`status-${c}`]}`}>
                        {STATUS_LABELS[c]}
                      </span>{" "}
                      {analysis.counts[c]}
                    </li>
                  ))}
                </ul>

                <div className={styles.categories}>
                  {CATEGORY_ORDER.map((c) => {
                    const items = analysis.items.filter((i) => i.category === c);
                    return (
                      <section key={c} aria-labelledby={`cat-${c}`} className={styles.category}>
                        <h3 id={`cat-${c}`}>{STATUS_LABELS[c]}</h3>
                        {items.length === 0 ? (
                          <p className={shared.muted}>None</p>
                        ) : (
                          <ul>
                            {items.map((i) => (
                              <li key={i.requirement.id}>
                                <strong>{i.requirement.name}</strong>
                                <span className={shared.muted}> — {matchDetail(i)}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </section>
                    );
                  })}
                </div>

                <section aria-labelledby="clarify-heading">
                  <h3 id="clarify-heading">Needs clarification</h3>
                  {analysis.needsClarification.length === 0 ? (
                    <p className={shared.muted}>Nothing needs clarification.</p>
                  ) : (
                    <ul className={styles.prompts}>
                      {analysis.needsClarification.map((i) => (
                        <li key={i.requirement.id}>{i.clarification}</li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}

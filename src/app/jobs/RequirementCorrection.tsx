"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import type { JobRequirement } from "@/lib/contracts";
import {
  REQUIREMENT_LIMITS,
  validateRequirementCorrection,
  type AcceptedRequirement,
} from "@/lib/jobRequirements";
import { normalizeSkillName } from "@/lib/profile";

/** Adds a reviewed correction through existing acceptance; never renames/deletes old data. */
export function RequirementCorrection({
  requirement,
  description,
  busy,
  onConfirm,
}: {
  requirement: JobRequirement;
  description: string;
  busy: boolean;
  onConfirm: (input: AcceptedRequirement) => Promise<boolean>;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(requirement.name);
  const [quote, setQuote] = useState(requirement.sourceQuote ?? requirement.name);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (normalizeSkillName(name) === normalizeSkillName(requirement.name)) {
      setError("Choose a different concise skill name. The original remains unchanged.");
      return;
    }
    const checked = validateRequirementCorrection(
      { name, sourceQuote: quote, importance: requirement.importance },
      description,
    );
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    if (await onConfirm(checked.value)) setEditing(false);
  }
  if (!editing)
    return (
      <button
        ref={trigger}
        type="button"
        disabled={busy}
        aria-label={`Correct name for ${requirement.name}`}
        onClick={() => {
          setName(requirement.name);
          setQuote(requirement.sourceQuote ?? requirement.name);
          setError(null);
          setEditing(true);
        }}
      >
        Correct name
      </button>
    );
  return (
    <form aria-label={`Correct requirement ${requirement.name}`} onSubmit={submit}>
      <p>
        Add a concise skill name from the current description. Keep the original wording and
        qualifications in the source quote. The original requirement stays unchanged until you
        remove it separately.
      </p>
      <label htmlFor={`${id}-name`}>Corrected skill name</label>
      <input
        id={`${id}-name`}
        value={name}
        maxLength={REQUIREMENT_LIMITS.maxName}
        disabled={busy}
        onChange={(e) => setName(e.target.value)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <label htmlFor={`${id}-quote`}>Original source quote</label>
      <textarea
        id={`${id}-quote`}
        value={quote}
        maxLength={300}
        disabled={busy}
        onChange={(e) => setQuote(e.target.value)}
      />
      {error && (
        <p id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy}>
        Save corrected requirement
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setEditing(false);
          requestAnimationFrame(() => trigger.current?.focus());
        }}
      >
        Cancel correction
      </button>
    </form>
  );
}

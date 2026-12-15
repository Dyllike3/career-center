"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { RequirementImportance, TargetJob } from "@/lib/contracts";
import {
  requirementNameError,
  validateRequirementCorrection,
  type AcceptedRequirement,
  type ProposedRequirement,
} from "@/lib/jobRequirements";
import { normalizeSkillName } from "@/lib/profile";

const SESSION_EXPIRED = "Your session has expired. Sign in again, then retry.";

export interface Proposal extends ProposedRequirement {
  selected: boolean;
  correctedName?: string;
  correctedQuote?: string;
}

async function failureMessage(res: Response, fallback: string): Promise<string> {
  if (res.status === 401) return SESSION_EXPIRED;
  try {
    const error = (await res.json())?.error;
    if (error?.fields && typeof error.fields === "object") {
      return `${fallback} ${Object.values(error.fields).join(" ")}`;
    }
    if (typeof error?.message === "string") return `${fallback} ${error.message}`;
  } catch {
    /* fall through */
  }
  return fallback;
}

const JSON_HEADERS = { "content-type": "application/json" };

/** Corrections and proposal selections share the existing authenticated acceptance route. */
function acceptSelection(jobId: string, requirements: AcceptedRequirement[]): Promise<Response> {
  return fetch(`/api/jobs/${jobId}/requirements`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ requirements }),
  });
}

/**
 * One job's requirement workflow: ask the AI for proposals (nothing saved), let the user
 * tick items, save only the ticked ones, and remove saved ones.
 */
export function useRequirements(job: TargetJob, onJobChange: (job: TargetJob) => void) {
  const [stored, setProposals] = useState<Proposal[] | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [ignored, setIgnored] = useState(0);
  const [finding, setFinding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const busy = useRef(false);

  // Whether a name is already saved follows the job as it is now, so removing a saved
  // requirement makes its suggestion selectable again without asking the AI again.
  const proposals = useMemo(() => {
    const saved = new Set(job.requirements.map((r) => normalizeSkillName(r.name)));
    return (
      stored?.map((p) => ({ ...p, alreadySaved: saved.has(normalizeSkillName(p.name)) })) ?? null
    );
  }, [stored, job.requirements]);

  const find = useCallback(async () => {
    if (busy.current) return; // a second click while the request runs must not send another
    busy.current = true;
    setFinding(true);
    setError(null);
    setMessage("");
    try {
      const res = await fetch(`/api/jobs/${job.id}/extract-requirements`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: "{}",
      });
      if (!res.ok) {
        setError(await failureMessage(res, "Could not find requirements."));
        return;
      }
      const { data } = (await res.json()) as {
        data: { requirements: ProposedRequirement[]; rejected: unknown[] };
      };
      // Proposals start unticked: nothing is saved without the user's explicit choice.
      setProposals(data.requirements.map((r) => ({ ...r, selected: false })));
      setIgnored(data.rejected.length);
      setMessage(
        data.requirements.length === 0
          ? "No requirements were found in this description."
          : `${data.requirements.length} suggestion${data.requirements.length === 1 ? "" : "s"} found.`,
      );
    } catch {
      setError("Could not find requirements. Check your connection and try again.");
    } finally {
      busy.current = false;
      setFinding(false);
    }
  }, [job.id]);

  const toggle = useCallback((name: string) => {
    setProposals(
      (list) =>
        list?.map((p) =>
          p.name === name && !p.alreadySaved ? { ...p, selected: !p.selected } : p,
        ) ?? null,
    );
  }, []);

  const setImportance = useCallback((name: string, importance: RequirementImportance) => {
    setProposals((list) => list?.map((p) => (p.name === name ? { ...p, importance } : p)) ?? null);
  }, []);

  const editProposal = useCallback(
    (name: string, edit: { correctedName?: string; correctedQuote?: string }) => {
      setProposals((list) => list?.map((p) => (p.name === name ? { ...p, ...edit } : p)) ?? null);
      setError(null);
    },
    [],
  );

  const correct = useCallback(
    async (input: AcceptedRequirement): Promise<boolean> => {
      if (busy.current || removingId) return false;
      const checked = validateRequirementCorrection(input, job.description ?? "");
      if (!checked.ok) {
        setError(checked.error);
        return false;
      }
      busy.current = true;
      setSaving(true);
      setError(null);
      try {
        const res = await acceptSelection(job.id, [checked.value]);
        if (!res.ok) {
          setError(await failureMessage(res, "Could not save the corrected requirement."));
          return false;
        }
        const { data } = (await res.json()) as { data: { job: TargetJob; added: unknown[] } };
        onJobChange(data.job);
        setFocusTick((n) => n + 1);
        setMessage(
          data.added.length
            ? "Corrected requirement added. The original is unchanged; remove it separately only after reviewing the correction."
            : "That skill is already saved. The original requirement is unchanged.",
        );
        return true;
      } catch {
        setError("Could not save the corrected requirement. Check your connection and try again.");
        return false;
      } finally {
        busy.current = false;
        setSaving(false);
      }
    },
    [job.id, job.description, onJobChange, removingId],
  );

  const dismiss = useCallback(() => {
    setProposals(null);
    setIgnored(0);
    setMessage("");
  }, []);

  const save = useCallback(async () => {
    if (busy.current || !proposals) return;
    const chosen = proposals.filter((p) => p.selected && !p.alreadySaved);
    if (chosen.length === 0) return;
    const selections: AcceptedRequirement[] = [];
    for (const p of chosen) {
      const input: AcceptedRequirement = {
        name: p.correctedName ?? p.name,
        importance: p.importance,
        sourceQuote: p.correctedQuote ?? p.sourceQuote,
      };
      const nameError = requirementNameError(input.name);
      if (nameError) {
        setError(nameError);
        return;
      }
      if (p.correctedName !== undefined || p.correctedQuote !== undefined) {
        const checked = validateRequirementCorrection(input, job.description ?? "");
        if (!checked.ok) {
          setError(checked.error);
          return;
        }
        selections.push(checked.value);
      } else {
        selections.push(input);
      }
    }
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const res = await acceptSelection(job.id, selections);
      if (!res.ok) {
        // The selections stay on screen so the user can retry.
        setError(await failureMessage(res, "Could not save the selected requirements."));
        return;
      }
      const { data } = (await res.json()) as {
        data: { job: TargetJob; added: unknown[]; skipped: string[] };
      };
      onJobChange(data.job);
      setFocusTick((n) => n + 1);
      setProposals(null);
      setIgnored(0);
      setMessage(
        `Saved ${data.added.length} requirement${data.added.length === 1 ? "" : "s"}.` +
          (data.skipped.length > 0 ? ` Already saved: ${data.skipped.join(", ")}.` : ""),
      );
    } catch {
      setError("Could not save the selected requirements. Check your connection and try again.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }, [job.id, job.description, proposals, onJobChange]);

  const remove = useCallback(
    async (requirementId: string) => {
      if (removingId) return;
      setRemovingId(requirementId);
      setError(null);
      try {
        const res = await fetch(`/api/jobs/${job.id}/requirements/${requirementId}`, {
          method: "DELETE",
        });
        // A 404 means it is already gone, which is what the user asked for.
        if (!res.ok && res.status !== 404) {
          setError(await failureMessage(res, "Could not remove the requirement."));
          return;
        }
        onJobChange({
          ...job,
          requirements: job.requirements.filter((r) => r.id !== requirementId),
        });
        setFocusTick((n) => n + 1);
        setMessage("Requirement removed.");
      } catch {
        setError("Could not remove the requirement. Check your connection and try again.");
      } finally {
        setRemovingId(null);
      }
    },
    [job, onJobChange, removingId],
  );

  return {
    proposals,
    correct,
    editProposal,
    ignored,
    finding,
    saving,
    removingId,
    focusTick,
    error,
    message,
    find,
    toggle,
    setImportance,
    dismiss,
    save,
    remove,
  };
}

/** Defensive readers for the saved-job analysis UI. No framework or I/O. */
import type { GapAnalysisResult } from "./contracts";
import { isSkillStatus, SKILL_STATUSES } from "./profile";
import { isUuid } from "./profileInput";

export function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}
export interface JobChoice {
  id: string;
  title: string;
  company?: string;
}
export function readJobChoices(raw: unknown): JobChoice[] | null {
  if (!Array.isArray(raw) || raw.length > 100) return null;
  const jobs: JobChoice[] = [];
  for (const job of raw) {
    if (
      !isRecord(job) ||
      !isUuid(job.id) ||
      typeof job.title !== "string" ||
      !job.title.trim() ||
      job.title.length > 150 ||
      (job.company !== undefined && (typeof job.company !== "string" || job.company.length > 150))
    )
      return null;
    jobs.push({
      id: job.id,
      title: job.title,
      ...(typeof job.company === "string" ? { company: job.company } : {}),
    });
  }
  return jobs;
}
export function isAnalysis(raw: unknown, jobId: string): raw is GapAnalysisResult {
  if (
    !isRecord(raw) ||
    raw.targetJobId !== jobId ||
    !Array.isArray(raw.items) ||
    raw.items.length > 50 ||
    !isRecord(raw.counts) ||
    typeof raw.generatedAt !== "string" ||
    !Number.isFinite(Date.parse(raw.generatedAt))
  )
    return false;
  const counts = { demonstrated: 0, "self-reported": 0, "confirmed-gap": 0, unknown: 0 };
  const ids = new Set<string>();
  for (const item of raw.items) {
    if (
      !isRecord(item) ||
      typeof item.requirementId !== "string" ||
      !item.requirementId ||
      ids.has(item.requirementId) ||
      typeof item.requirementName !== "string" ||
      !item.requirementName.trim() ||
      item.requirementName.length > 100 ||
      !isSkillStatus(item.category) ||
      (item.importance !== "required" && item.importance !== "preferred") ||
      (item.clarification !== undefined && typeof item.clarification !== "string") ||
      (item.matchedSkillId !== undefined && typeof item.matchedSkillId !== "string")
    )
      return false;
    ids.add(item.requirementId);
    counts[item.category]++;
  }
  return SKILL_STATUSES.every(
    (status) => raw.counts && isRecord(raw.counts) && raw.counts[status] === counts[status],
  );
}

/**
 * Job Center domain logic (issue #10): validation of untrusted job input and
 * pure helpers that build and update a TargetJob. No React, Next, or I/O.
 * The job description is untrusted data: its inner content is kept exactly as written; only
 * leading and trailing whitespace is trimmed.
 *
 * Limits count JavaScript string length (UTF-16 units), so an emoji counts as 2. The SQL
 * check constraints count characters, so anything accepted here also satisfies them. JS
 * `trim()` also removes tabs and other Unicode spaces that SQL `btrim` keeps; the app
 * rejects such blank titles first.
 */
import type { TargetJob } from "./contracts";
import { isHttpUrl, type ValidationResult } from "./profileInput";

export const JOB_LIMITS = {
  maxTitle: 150,
  maxCompany: 150,
  maxUrl: 2000,
  maxDescription: 20_000,
  maxJobsPerUser: 100,
} as const;

/** Validated fields for a new job. Optional fields are absent, never empty. */
export interface JobInput {
  title: string;
  company?: string;
  url?: string;
  description?: string;
}

/** Validated partial update. `null` clears an optional field. */
export interface JobPatch {
  title?: string;
  company?: string | null;
  url?: string | null;
  description?: string | null;
}

type OptionalField = "company" | "url" | "description";
const OPTIONAL_FIELDS: readonly OptionalField[] = ["company", "url", "description"];

const OPTIONAL_RULES: Record<OptionalField, { max: number; label: string; http?: boolean }> = {
  company: { max: JOB_LIMITS.maxCompany, label: "Company" },
  url: { max: JOB_LIMITS.maxUrl, label: "URL", http: true },
  description: { max: JOB_LIMITS.maxDescription, label: "Description" },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkTitle(raw: unknown, fields: Record<string, string>): string | undefined {
  if (typeof raw !== "string" || raw.trim() === "") {
    fields.title = "Job title is required.";
    return undefined;
  }
  const title = raw.trim();
  if (title.length > JOB_LIMITS.maxTitle) {
    fields.title = `Job title must be at most ${JOB_LIMITS.maxTitle} characters.`;
    return undefined;
  }
  return title;
}

/** Returns the trimmed text, `null` when blank, or `undefined` after recording an error. */
function checkOptional(
  field: OptionalField,
  raw: unknown,
  fields: Record<string, string>,
): string | null | undefined {
  if (raw === undefined || raw === null) return null;
  const rule = OPTIONAL_RULES[field];
  if (typeof raw !== "string") {
    fields[field] = `${rule.label} must be text.`;
    return undefined;
  }
  const text = raw.trim();
  if (text === "") return null;
  if (text.length > rule.max) {
    fields[field] = `${rule.label} must be at most ${rule.max} characters.`;
    return undefined;
  }
  if (rule.http && !isHttpUrl(text)) {
    fields[field] = "URL must start with http:// or https://.";
    return undefined;
  }
  return text;
}

function invalid(fields: Record<string, string>): ValidationResult<never> {
  return { ok: false, error: "Some fields are invalid.", fields };
}

/** Validate a request body for creating a job. Unknown keys (userId, id…) are ignored. */
export function validateJobInput(raw: unknown): ValidationResult<JobInput> {
  if (!isRecord(raw)) return invalid({ body: "Body must be a JSON object." });
  const fields: Record<string, string> = {};
  const title = checkTitle(raw.title, fields);
  const value: JobInput = { title: title ?? "" };
  for (const field of OPTIONAL_FIELDS) {
    const text = checkOptional(field, raw[field], fields);
    if (text) value[field] = text;
  }
  return Object.keys(fields).length > 0 ? invalid(fields) : { ok: true, value };
}

/** Validate a partial update. Present optional fields that are blank or null mean "clear". */
export function validateJobPatch(raw: unknown): ValidationResult<JobPatch> {
  if (!isRecord(raw)) return invalid({ body: "Body must be a JSON object." });
  const fields: Record<string, string> = {};
  const value: JobPatch = {};
  let touched = false;
  if ("title" in raw) {
    touched = true;
    const title = checkTitle(raw.title, fields);
    if (title !== undefined) value.title = title;
  }
  for (const field of OPTIONAL_FIELDS) {
    if (!(field in raw)) continue;
    touched = true;
    const text = checkOptional(field, raw[field], fields);
    if (text !== undefined) value[field] = text;
  }
  if (!touched) return invalid({ body: "Provide at least one field to update." });
  return Object.keys(fields).length > 0 ? invalid(fields) : { ok: true, value };
}

export function buildJob(input: JobInput, meta: { id: string; now: string }): TargetJob {
  const job: TargetJob = {
    id: meta.id,
    title: input.title,
    requirements: [],
    createdAt: meta.now,
  };
  if (input.company) job.company = input.company;
  if (input.url) job.url = input.url;
  if (input.description) job.description = input.description;
  return job;
}

/** Return a new job with the patch applied; cleared fields are removed, not left empty. */
export function applyJobPatch(job: TargetJob, patch: JobPatch): TargetJob {
  const next: TargetJob = { ...job };
  if (patch.title !== undefined) next.title = patch.title;
  for (const field of OPTIONAL_FIELDS) {
    const change = patch[field];
    if (change === undefined) continue;
    if (change === null) delete next[field];
    else next[field] = change;
  }
  return next;
}

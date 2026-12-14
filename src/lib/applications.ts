import type { ApplicationRecord, ApplicationStage } from "./contracts";
import { isRecord } from "./jobAnalysisResponse";
import { isCalendarDate } from "./planner";
import { isUuid, type ValidationResult } from "./profileInput";
export const APPLICATION_STAGES: ApplicationStage[] = [
  "saved",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "withdrawn",
];
export interface ApplicationInput {
  company: string;
  role: string;
  stage: ApplicationStage;
  targetJobId?: string;
  appliedOn?: string;
  notes?: string;
}
export interface ApplicationPatch {
  company?: string;
  role?: string;
  stage?: ApplicationStage;
  targetJobId?: string | null;
  appliedOn?: string | null;
  notes?: string | null;
}
const optional = ["targetJobId", "appliedOn", "notes"] as const;
function validate(
  raw: unknown,
  partial: boolean,
): ValidationResult<ApplicationPatch> {
  if (!isRecord(raw))
    return {
      ok: false,
      error: "Expected a JSON object.",
      fields: { body: "Expected a JSON object." },
    };
  const fields: Record<string, string> = {},
    value: ApplicationPatch = {};
  let touched = false;
  for (const key of ["company", "role"] as const) {
    if (partial && !(key in raw)) continue;
    touched = true;
    const text = raw[key];
    if (typeof text !== "string" || !text.trim() || text.trim().length > 150)
      fields[key] = "Enter 1–150 characters.";
    else value[key] = text.trim();
  }
  if ("stage" in raw) {
    touched = true;
    if (
      typeof raw.stage !== "string" ||
      !APPLICATION_STAGES.includes(raw.stage as ApplicationStage)
    )
      fields.stage = "Choose a valid stage.";
    else value.stage = raw.stage as ApplicationStage;
  } else if (!partial) value.stage = "saved";
  for (const key of optional) {
    if (!(key in raw)) continue;
    touched = true;
    const text = raw[key];
    if (text === null || text === "") {
      value[key] = null;
      continue;
    }
    if (typeof text !== "string") {
      fields[key] = "Enter text.";
      continue;
    }
    const cleaned = text.trim();
    if (!cleaned) {
      value[key] = null;
      continue;
    }
    if (key === "notes" && cleaned.length > 4000)
      fields.notes = "Notes must be at most 4000 characters.";
    else if (key === "appliedOn" && !isCalendarDate(cleaned))
      fields.appliedOn = "Enter a real date (1900–2201).";
    else if (key === "targetJobId" && !isUuid(cleaned))
      fields.targetJobId = "Choose a valid target job.";
    else value[key] = key === "targetJobId" ? cleaned.toLowerCase() : cleaned;
  }
  if (partial && !touched)
    fields.body = "Provide at least one field to update.";
  return Object.keys(fields).length
    ? { ok: false, error: "Some fields are invalid.", fields }
    : { ok: true, value };
}
export function validateApplicationInput(
  raw: unknown,
): ValidationResult<ApplicationInput> {
  const checked = validate(raw, false);
  if (!checked.ok) return checked;
  const p = checked.value;
  return {
    ok: true,
    value: {
      company: p.company!,
      role: p.role!,
      stage: p.stage!,
      ...(p.targetJobId ? { targetJobId: p.targetJobId } : {}),
      ...(p.appliedOn ? { appliedOn: p.appliedOn } : {}),
      ...(p.notes ? { notes: p.notes } : {}),
    },
  };
}
export function validateApplicationPatch(
  raw: unknown,
): ValidationResult<ApplicationPatch> {
  return validate(raw, true);
}
export function applyApplicationPatch(
  old: ApplicationRecord,
  patch: ApplicationPatch,
  now: string,
): ApplicationRecord {
  const next = { ...old, updatedAt: now };
  for (const key of ["company", "role", "stage"] as const) {
    const value = patch[key];
    if (value !== undefined) Object.assign(next, { [key]: value });
  }
  for (const key of optional) {
    const value = patch[key];
    if (value === null) delete next[key];
    else if (value !== undefined) next[key] = value;
  }
  return next;
}
export function isApplication(raw: unknown): raw is ApplicationRecord {
  if (
    !isRecord(raw) ||
    !isUuid(raw.id) ||
    typeof raw.updatedAt !== "string" ||
    !Number.isFinite(Date.parse(raw.updatedAt))
  )
    return false;
  const parsed = validateApplicationInput(raw);
  return (
    parsed.ok &&
    typeof raw.company === "string" &&
    typeof raw.role === "string" &&
    typeof raw.stage === "string" &&
    APPLICATION_STAGES.includes(raw.stage as ApplicationStage) &&
    (raw.targetJobId === undefined || isUuid(raw.targetJobId)) &&
    (raw.appliedOn === undefined || isCalendarDate(raw.appliedOn)) &&
    (raw.notes === undefined || typeof raw.notes === "string")
  );
}
export function readApplications(raw: unknown): ApplicationRecord[] {
  if (!Array.isArray(raw) || !raw.every(isApplication))
    throw Error("Invalid application data.");
  return raw;
}

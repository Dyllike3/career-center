/**
 * Experiences & Projects (T7, issue #6). Pure validation for untrusted input.
 *
 * Domain rule: a project's skill links record context only. Nothing here
 * changes a skill's status or evidence.
 */
import type { Experience, Project } from "./contracts";
import { normalizeSkillName, type Profile, type Result } from "./profile";
import { isHttpUrl, type ValidationResult } from "./profileInput";

export const HISTORY_LIMITS = {
  maxItems: 100,
  maxTitleLength: 200,
  maxDescriptionLength: 4000,
  maxUrlLength: 2000,
  maxSkillLinks: 50,
  maxSkillNameLength: 100,
} as const;

export type ExperienceInput = Omit<Experience, "id">;
export type ProjectInput = Omit<Project, "id">;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A real calendar date written as YYYY-MM-DD. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const m = ISO_DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid<T>(fields: Record<string, string>): ValidationResult<T> {
  return { ok: false, error: "Some fields are invalid.", fields };
}

/** Required text, trimmed, 1..max chars. Records a field message on failure. */
function requiredText(
  raw: unknown,
  field: string,
  label: string,
  max: number,
  fields: Record<string, string>,
): string {
  if (typeof raw !== "string" || raw.trim() === "") {
    fields[field] = `${label} is required.`;
    return "";
  }
  const text = raw.trim();
  if (text.length > max) fields[field] = `${label} must be at most ${max} characters.`;
  return text;
}

/** Optional text: absent, null, or blank → undefined. */
function optionalText(
  raw: unknown,
  field: string,
  label: string,
  max: number,
  fields: Record<string, string>,
): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "string") {
    fields[field] = `${label} must be text.`;
    return undefined;
  }
  const text = raw.trim();
  if (text === "") return undefined;
  if (text.length > max) fields[field] = `${label} must be at most ${max} characters.`;
  return text;
}

function optionalDate(
  raw: unknown,
  field: string,
  label: string,
  fields: Record<string, string>,
): string | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (!isIsoDate(raw)) {
    fields[field] = `${label} must be a valid date (YYYY-MM-DD).`;
    return undefined;
  }
  return raw;
}

export function validateExperienceInput(raw: unknown): ValidationResult<ExperienceInput> {
  if (!isRecord(raw)) return invalid({ body: "Expected an object." });
  const { maxTitleLength, maxDescriptionLength } = HISTORY_LIMITS;
  const fields: Record<string, string> = {};
  const title = requiredText(raw.title, "title", "Job title", maxTitleLength, fields);
  const organization = requiredText(
    raw.organization,
    "organization",
    "Organization",
    maxTitleLength,
    fields,
  );
  const startDate = optionalDate(raw.startDate, "startDate", "Start date", fields);
  const endDate = optionalDate(raw.endDate, "endDate", "End date", fields);
  const description = optionalText(
    raw.description,
    "description",
    "Description",
    maxDescriptionLength,
    fields,
  );
  // ISO dates compare correctly as strings.
  if (startDate && endDate && endDate < startDate)
    fields.endDate = "End date cannot be before the start date.";
  if (Object.keys(fields).length > 0) return invalid(fields);

  return {
    ok: true,
    value: {
      title,
      organization,
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      ...(description ? { description } : {}),
    },
  };
}

function validateSkillLinks(raw: unknown, fields: Record<string, string>): string[] {
  const { maxSkillLinks, maxSkillNameLength } = HISTORY_LIMITS;
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    fields.skillNames = "Skills must be a list.";
    return [];
  }
  const names: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string" || item.trim() === "" || item.trim().length > maxSkillNameLength) {
      fields.skillNames = `Each skill must be 1–${maxSkillNameLength} characters.`;
      return [];
    }
    const key = normalizeSkillName(item);
    if (!seen.has(key)) {
      seen.add(key);
      names.push(item.trim());
    }
  }
  if (names.length > maxSkillLinks)
    fields.skillNames = `A project can link at most ${maxSkillLinks} skills.`;
  return names;
}

export function validateProjectInput(raw: unknown): ValidationResult<ProjectInput> {
  if (!isRecord(raw)) return invalid({ body: "Expected an object." });
  const { maxTitleLength, maxDescriptionLength, maxUrlLength } = HISTORY_LIMITS;
  const fields: Record<string, string> = {};
  const name = requiredText(raw.name, "name", "Project name", maxTitleLength, fields);
  const description = optionalText(
    raw.description,
    "description",
    "Description",
    maxDescriptionLength,
    fields,
  );

  let url: string | undefined;
  if (raw.url !== undefined && raw.url !== null && raw.url !== "") {
    const candidate = typeof raw.url === "string" ? raw.url.trim() : "";
    if (candidate.length > maxUrlLength || !isHttpUrl(candidate)) {
      fields.url = `Link must be an http(s) address of at most ${maxUrlLength} characters.`;
    } else {
      url = candidate;
    }
  }
  const skillNames = validateSkillLinks(raw.skillNames, fields);
  if (Object.keys(fields).length > 0) return invalid(fields);

  return {
    ok: true,
    value: { name, ...(description ? { description } : {}), ...(url ? { url } : {}), skillNames },
  };
}

/**
 * Map linked skill names to the profile's spelling; every link must exist in
 * the profile. Links in `alreadyLinked` (the project's stored links) are kept
 * as stored even if the skill has since left the profile, so an unrelated
 * edit is not blocked (T7 review L1). Readers of `Project.skillNames` must
 * therefore tolerate names that are no longer in the profile.
 */
export function resolveSkillLinks(
  skillNames: string[],
  profile: Profile,
  alreadyLinked: string[] = [],
): Result<string[]> {
  const byKey = new Map(profile.skills.map((s) => [normalizeSkillName(s.name), s.name]));
  const kept = new Map(alreadyLinked.map((n) => [normalizeSkillName(n), n]));
  const resolve = (n: string) =>
    byKey.get(normalizeSkillName(n)) ?? kept.get(normalizeSkillName(n));
  const missing = skillNames.filter((n) => resolve(n) === undefined);
  if (missing.length > 0) {
    return {
      ok: false,
      error: `Not in your profile: ${missing.join(", ")}. Add the skill on your Career Profile first.`,
    };
  }
  return { ok: true, value: skillNames.map((n) => resolve(n)!) };
}

/** True when some skill kept its id but changed its name. */
export function hasSkillRenames(before: Profile, after: Profile): boolean {
  const newNameById = new Map(after.skills.map((s) => [s.id, s.name]));
  return before.skills.some((s) => {
    const newName = newNameById.get(s.id);
    return newName !== undefined && newName !== s.name;
  });
}

/**
 * Project links are stored by skill name (PROF-3). When the profile renames a
 * skill (same id, new name), return the links with the new names; null when
 * no linked skill was renamed. Links to removed skills are kept as they are.
 */
export function renameSkillLinks(
  skillNames: string[],
  before: Profile,
  after: Profile,
): string[] | null {
  const newNameById = new Map(after.skills.map((s) => [s.id, s.name]));
  const renames = new Map<string, string>();
  for (const s of before.skills) {
    const newName = newNameById.get(s.id);
    if (newName !== undefined && newName !== s.name) {
      renames.set(normalizeSkillName(s.name), newName);
    }
  }
  if (!skillNames.some((n) => renames.has(normalizeSkillName(n)))) return null;
  const result = new Map<string, string>();
  for (const n of skillNames) {
    const name = renames.get(normalizeSkillName(n)) ?? n;
    if (!result.has(normalizeSkillName(name))) result.set(normalizeSkillName(name), name);
  }
  return [...result.values()];
}

/**
 * Strict validation of a Career Profile received from a client (PUT
 * /api/profile). Unlike parseProfile (lenient, for stored data), this rejects
 * invalid input with per-field messages instead of dropping items.
 */
import {
  isSkillStatus,
  normalizeSkillName,
  type Evidence,
  type Profile,
  type Skill,
} from "./profile";

export const PROFILE_LIMITS = {
  maxSkills: 200,
  maxEvidencePerSkill: 50,
  maxNameLength: 100,
  maxEvidenceTextLength: 1000,
  maxUrlLength: 2000,
} as const;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; fields: Record<string, string> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isHttpUrl(value: string): boolean {
  // new URL() alone accepts "http:evil.com"; require "//" so the app and the
  // database check (url ~* '^https?://') agree.
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(fields: Record<string, string>): ValidationResult<never> {
  return { ok: false, error: "Some fields are invalid.", fields };
}

function validateEvidence(
  raw: unknown,
  path: string,
  fields: Record<string, string>,
  seenIds: Set<string>,
): Evidence | null {
  if (!isRecord(raw)) {
    fields[path] = "Evidence must be an object.";
    return null;
  }
  const { maxEvidenceTextLength, maxUrlLength } = PROFILE_LIMITS;
  let valid = true;
  if (!isUuid(raw.id)) {
    fields[`${path}.id`] = "Evidence id must be a UUID.";
    valid = false;
  } else if (seenIds.has(raw.id.toLowerCase())) {
    fields[`${path}.id`] = "Duplicate evidence id.";
    valid = false;
  }
  const text = typeof raw.text === "string" ? raw.text.trim() : "";
  if (text === "") {
    fields[`${path}.text`] = "Evidence description is required.";
    valid = false;
  } else if (text.length > maxEvidenceTextLength) {
    fields[`${path}.text`] = `Evidence description must be at most ${maxEvidenceTextLength} characters.`;
    valid = false;
  }
  let url: string | undefined;
  if (raw.url !== undefined && raw.url !== null) {
    const trimmed = typeof raw.url === "string" ? raw.url.trim() : null;
    if (trimmed === null) {
      fields[`${path}.url`] = "Link must be text.";
      valid = false;
    } else if (trimmed !== "") {
      if (trimmed.length > maxUrlLength) {
        fields[`${path}.url`] = `Link must be at most ${maxUrlLength} characters.`;
        valid = false;
      } else if (!isHttpUrl(trimmed)) {
        fields[`${path}.url`] = "Link must start with http:// or https://.";
        valid = false;
      } else {
        url = trimmed;
      }
    }
  }
  if (!valid) return null;
  seenIds.add((raw.id as string).toLowerCase());
  return url ? { id: raw.id as string, text, url } : { id: raw.id as string, text };
}

function validateSkill(
  raw: unknown,
  path: string,
  fields: Record<string, string>,
  seen: { skillIds: Set<string>; names: Map<string, string>; evidenceIds: Set<string> },
): Skill | null {
  if (!isRecord(raw)) {
    fields[path] = "Skill must be an object.";
    return null;
  }
  const { maxNameLength, maxEvidencePerSkill } = PROFILE_LIMITS;
  let valid = true;

  if (!isUuid(raw.id)) {
    fields[`${path}.id`] = "Skill id must be a UUID.";
    valid = false;
  } else if (seen.skillIds.has(raw.id.toLowerCase())) {
    fields[`${path}.id`] = "Duplicate skill id.";
    valid = false;
  } else {
    seen.skillIds.add(raw.id.toLowerCase());
  }

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name === "") {
    fields[`${path}.name`] = "Skill name is required.";
    valid = false;
  } else if (name.length > maxNameLength) {
    fields[`${path}.name`] = `Skill name must be at most ${maxNameLength} characters.`;
    valid = false;
  } else {
    const key = normalizeSkillName(name);
    const existing = seen.names.get(key);
    if (existing !== undefined) {
      fields[`${path}.name`] = `"${existing}" is already in your profile.`;
      valid = false;
    } else {
      seen.names.set(key, name);
    }
  }

  let evidence: Evidence[] = [];
  if (raw.evidence !== undefined) {
    if (!Array.isArray(raw.evidence)) {
      fields[`${path}.evidence`] = "Evidence must be a list.";
      valid = false;
    } else if (raw.evidence.length > maxEvidencePerSkill) {
      fields[`${path}.evidence`] = `A skill can have at most ${maxEvidencePerSkill} evidence items.`;
      valid = false;
    } else {
      const parsed = raw.evidence.map((e, i) =>
        validateEvidence(e, `${path}.evidence.${i}`, fields, seen.evidenceIds),
      );
      if (parsed.some((e) => e === null)) valid = false;
      evidence = parsed.filter((e): e is Evidence => e !== null);
    }
  }

  if (!isSkillStatus(raw.status)) {
    fields[`${path}.status`] = "Choose a valid status.";
    valid = false;
  } else if (raw.status === "demonstrated" && evidence.length === 0) {
    fields[`${path}.status`] =
      "A skill can only be Demonstrated once it has at least one evidence item.";
    valid = false;
  }

  if (!valid) return null;
  return { id: raw.id as string, name, status: raw.status as Skill["status"], evidence };
}

export function validateProfileInput(raw: unknown): ValidationResult<Profile> {
  if (!isRecord(raw) || !Array.isArray(raw.skills)) {
    return invalid({ skills: "Profile must have a list of skills." });
  }
  if (raw.skills.length > PROFILE_LIMITS.maxSkills) {
    return invalid({ skills: `A profile can have at most ${PROFILE_LIMITS.maxSkills} skills.` });
  }
  const fields: Record<string, string> = {};
  const seen = { skillIds: new Set<string>(), names: new Map<string, string>(), evidenceIds: new Set<string>() };
  const skills = raw.skills.map((s, i) => validateSkill(s, `skills.${i}`, fields, seen));
  if (Object.keys(fields).length > 0) return invalid(fields);
  return { ok: true, value: { skills: skills as Skill[] } };
}

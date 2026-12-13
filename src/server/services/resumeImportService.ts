import type { AuthUser } from "@/lib/contracts";
import {
  applyAcceptedSkills,
  buildExtractionPrompt,
  EXTRACTION_SCHEMA,
  validateExtraction,
  type AcceptedSkill,
  type ResumeExtraction,
} from "@/lib/resumeImport";
import type { Profile } from "@/lib/profile";
import { getLlmClient } from "../llm";
import { getProfileService } from "./profileService";

export class AiInvalidOutputError extends Error {}

/** Ask the model for proposals and validate them. Saves nothing. */
export async function extractResumeSkills(user: AuthUser, text: string): Promise<ResumeExtraction> {
  const profile = await (await getProfileService(user)).load();
  const prompt = buildExtractionPrompt(text);
  const raw = await getLlmClient().completeJson({
    task: "resume-extraction",
    ...prompt,
    schema: EXTRACTION_SCHEMA,
    document: text,
    maxTokens: 16000,
  });
  const result = validateExtraction(raw, text, profile);
  if (!result.ok) throw new AiInvalidOutputError(result.error);
  return result.value;
}

/** Save only the skills the user selected; existing skills are never overwritten. */
export async function acceptResumeSkills(
  user: AuthUser,
  accepted: AcceptedSkill[],
): Promise<{ profile: Profile; added: string[]; skipped: string[] }> {
  let added: string[] = [];
  let skipped: string[] = [];
  const result = await (await getProfileService(user)).update((current) => {
    const applied = applyAcceptedSkills(current, accepted, () => crypto.randomUUID());
    added = applied.added;
    skipped = applied.skipped;
    return { ok: true, value: applied.profile };
  });
  if (!result.ok) throw new Error(result.error);
  return { profile: result.value, added, skipped };
}

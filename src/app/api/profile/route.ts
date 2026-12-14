import { fail, ok, readJson, withUser } from "@/server/http";
import { projectService } from "@/server/services/careerHistoryService";
import { getProfileService } from "@/server/services/profileService";

/** 200 skills × 50 evidence items is far below this; anything larger is abuse. */
const MAX_PROFILE_BYTES = 512 * 1024;

export const GET = withUser(async (user) => {
  const service = await getProfileService(user);
  return ok(await service.load());
});

export const PUT = withUser(async (user, request) => {
  const body = await readJson(request, MAX_PROFILE_BYTES);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  const input = body.value as { profile?: unknown } | null;
  if (typeof input !== "object" || input === null || !("profile" in input)) {
    return fail(400, "validation_failed", "Body must be { profile }.", { profile: "Required." });
  }
  // Only `profile` is read; any userId in the body is ignored by design.
  const service = await getProfileService(user);
  const before = await service.load();
  const result = await service.replace(input.profile);
  if (!result.ok) return fail(400, "validation_failed", result.error, result.fields);
  try {
    await projectService.followSkillRenames(user, before, result.value);
  } catch (error) {
    // The profile itself was saved; stale links are visible and editable (PROF-3).
    console.error("project link update after skill rename failed:", error);
  }
  return ok(result.value);
});

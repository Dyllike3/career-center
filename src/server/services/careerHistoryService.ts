import type { AuthUser, Experience, Project } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";
import {
  HISTORY_LIMITS,
  hasSkillRenames,
  renameSkillLinks,
  resolveSkillLinks,
  type ExperienceInput,
  type ProjectInput,
} from "@/lib/careerHistory";
import { getExperienceRepository, getProjectRepository } from "../db";
import type { RecordRepository } from "../db/types";
import { getProfileService } from "./profileService";

/** The record does not exist for this user (another user's id looks the same). */
export class HistoryNotFoundError extends Error {}

/** Valid input that cannot be saved (limit reached, unknown skill link). Nothing was saved. */
export class HistoryRejectedError extends Error {
  constructor(
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

async function create<T extends { id: string }>(
  repo: RecordRepository<T>,
  user: AuthUser,
  record: T,
  label: string,
) {
  if ((await repo.list(user.id)).length >= HISTORY_LIMITS.maxItems) {
    throw new HistoryRejectedError(
      `You can store at most ${HISTORY_LIMITS.maxItems} ${label}. Delete one first.`,
    );
  }
  await repo.insert(user.id, record);
  return record;
}

async function update<T extends { id: string }>(
  repo: RecordRepository<T>,
  user: AuthUser,
  record: T,
) {
  if (!(await repo.update(user.id, record))) throw new HistoryNotFoundError("Not found.");
  return record;
}

async function remove<T extends { id: string }>(
  repo: RecordRepository<T>,
  user: AuthUser,
  id: string,
) {
  if (!(await repo.remove(user.id, id))) throw new HistoryNotFoundError("Not found.");
  return { id };
}

/**
 * Links must name skills in the user's own profile; stored with the profile's
 * spelling. On update, links the project already has are kept even if the
 * skill was removed from the profile since (review L1).
 */
async function withResolvedLinks(
  user: AuthUser,
  input: ProjectInput,
  alreadyLinked: string[] = [],
): Promise<ProjectInput> {
  const profile = await (await getProfileService(user)).load();
  const links = resolveSkillLinks(input.skillNames, profile, alreadyLinked);
  if (!links.ok)
    throw new HistoryRejectedError("Some fields are invalid.", { skillNames: links.error });
  return { ...input, skillNames: links.value };
}

export const experienceService = {
  list: async (user: AuthUser): Promise<Experience[]> =>
    (await getExperienceRepository(user)).list(user.id),
  create: async (user: AuthUser, input: ExperienceInput): Promise<Experience> =>
    create(
      await getExperienceRepository(user),
      user,
      { id: crypto.randomUUID(), ...input },
      "experiences",
    ),
  update: async (user: AuthUser, id: string, input: ExperienceInput): Promise<Experience> =>
    update(await getExperienceRepository(user), user, { id, ...input }),
  remove: async (user: AuthUser, id: string) =>
    remove(await getExperienceRepository(user), user, id),
};

export const projectService = {
  list: async (user: AuthUser): Promise<Project[]> =>
    (await getProjectRepository(user)).list(user.id),
  create: async (user: AuthUser, input: ProjectInput): Promise<Project> =>
    create(
      await getProjectRepository(user),
      user,
      { id: crypto.randomUUID(), ...(await withResolvedLinks(user, input)) },
      "projects",
    ),
  update: async (user: AuthUser, id: string, input: ProjectInput): Promise<Project> => {
    const repo = await getProjectRepository(user);
    const current = (await repo.list(user.id)).find((p) => p.id === id);
    if (!current) throw new HistoryNotFoundError("Not found.");
    return update(repo, user, {
      id,
      ...(await withResolvedLinks(user, input, current.skillNames)),
    });
  },
  remove: async (user: AuthUser, id: string) => remove(await getProjectRepository(user), user, id),
  /** After a profile save: point the user's project links at renamed skills (PROF-3). */
  followSkillRenames: async (user: AuthUser, before: Profile, after: Profile): Promise<void> => {
    // Most saves rename nothing; skip the project read entirely (review R5).
    if (!hasSkillRenames(before, after)) return;
    const repo = await getProjectRepository(user);
    for (const p of await repo.list(user.id)) {
      const skillNames = renameSkillLinks(p.skillNames, before, after);
      if (skillNames) await repo.update(user.id, { ...p, skillNames });
    }
  },
};

import type { AuthUser } from "@/lib/contracts";
import {
  validateApplicationInput,
  validateApplicationPatch,
} from "@/lib/applications";
import { isRecord } from "@/lib/jobAnalysisResponse";
import { isUuid } from "@/lib/profileInput";
import {
  getApplicationRepository,
  type ApplicationRepository,
} from "../db/applications";
import { getJobRepository } from "../db/jobs";
import type { JobRepository } from "../db/jobs/types";
const missing = { ok: false, kind: "not_found" } as const;
export function createApplicationService(
  repo: ApplicationRepository,
  jobs: JobRepository,
  user: AuthUser,
) {
  return {
    list: () => repo.list(user.id),
    async create(raw: unknown) {
      const parsed = validateApplicationInput(raw);
      if (!parsed.ok) return { ...parsed, kind: "validation" } as const;
      if (
        parsed.value.targetJobId &&
        !(await jobs.get(user.id, parsed.value.targetJobId))
      )
        return missing;
      const record = {
        ...parsed.value,
        id: crypto.randomUUID(),
        updatedAt: new Date().toISOString(),
      };
      await repo.create(user.id, record);
      return { ok: true, value: record } as const;
    },
    async update(raw: unknown) {
      if (!isRecord(raw) || !isUuid(raw.id)) return missing;
      const record = (await repo.list(user.id)).find(
        (r) => r.id === String(raw.id).toLowerCase(),
      );
      if (!record) return missing;
      const patch = validateApplicationPatch(raw);
      if (!patch.ok) return { ...patch, kind: "validation" } as const;
      if (
        patch.value.targetJobId &&
        !(await jobs.get(user.id, patch.value.targetJobId))
      )
        return missing;
      const updated = await repo.update(
        user.id,
        record.id,
        patch.value,
        new Date().toISOString(),
      );
      if (!updated) return missing;
      return { ok: true, value: updated } as const;
    },
  };
}
export async function getApplicationService(user: AuthUser) {
  return createApplicationService(
    await getApplicationRepository(user),
    await getJobRepository(user),
    user,
  );
}

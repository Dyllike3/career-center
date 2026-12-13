// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MemoryApplicationRepository,
  SupabaseApplicationRepository,
} from "./index";
const id = "aaaaaaaa-0000-4000-8000-000000000001",
  record = {
    id,
    company: "Example",
    role: "Dev",
    stage: "applied" as const,
    appliedOn: "2026-12-13",
    notes: "Fictional",
    targetJobId: id,
    updatedAt: "2026-12-13T00:00:00Z",
  };
function fake(data: unknown, error: unknown = null) {
  const calls: unknown[][] = [];
  const b: unknown = new Proxy(
    {},
    {
      get(_, p: string) {
        if (p === "then")
          return (resolve: (v: unknown) => unknown) => resolve({ data, error });
        return (...args: unknown[]) => {
          calls.push([p, ...args]);
          return b;
        };
      },
    },
  );
  return {
    calls,
    client: {
      from: (table: string) => {
        calls.push(["from", table]);
        return b;
      },
    } as unknown as SupabaseClient,
  };
}
describe("application repositories", () => {
  it("maps rows and owner filters and writes only bound owner", async () => {
    const f = fake([
      {
        id,
        company: record.company,
        role: record.role,
        stage: record.stage,
        applied_on: record.appliedOn,
        notes: record.notes,
        target_job_id: id,
        updated_at: record.updatedAt,
      },
    ]);
    const repo = new SupabaseApplicationRepository(f.client, id);
    expect(await repo.list(id)).toEqual([record]);
    expect(f.calls).toContainEqual(["eq", "user_id", id]);
    await repo.create(id, record);
    expect(f.calls).toContainEqual([
      "insert",
      {
        id,
        user_id: id,
        company: record.company,
        role: record.role,
        stage: record.stage,
        applied_on: record.appliedOn,
        notes: record.notes,
        target_job_id: id,
        updated_at: record.updatedAt,
      },
    ]);
    expect(
      await repo.update(id, id, { stage: "offer" }, record.updatedAt),
    ).toBeTruthy();
    expect(f.calls).toContainEqual(["eq", "id", id]);
    expect(f.calls).toContainEqual([
      "update",
      { stage: "offer", updated_at: record.updatedAt },
    ]);
  });
  it("rejects session mismatch/storage errors/corrupt rows", async () => {
    const repo = new SupabaseApplicationRepository(fake(null, {}).client, id);
    await expect(repo.list("other")).rejects.toThrow();
    await expect(repo.create("other", record)).rejects.toThrow();
    await expect(
      repo.update("other", id, { stage: "offer" }, record.updatedAt),
    ).rejects.toThrow();
    await expect(repo.list(id)).rejects.toThrow();
    await expect(repo.create(id, record)).rejects.toThrow();
    await expect(
      repo.update(id, id, { stage: "offer" }, record.updatedAt),
    ).rejects.toThrow();
    for (const data of [[{}], [null], {}])
      await expect(
        new SupabaseApplicationRepository(fake(data).client, id).list(id),
      ).rejects.toThrow();
    expect(
      await new SupabaseApplicationRepository(fake([]).client, id).update(
        id,
        id,
        { stage: "offer" },
        record.updatedAt,
      ),
    ).toBeNull();
  });
  it("memory isolates, copies and sorts by update time", async () => {
    const repo = new MemoryApplicationRepository();
    await repo.create(id, record);
    await repo.create(id, {
      ...record,
      id: "bbbbbbbb-0000-4000-8000-000000000001",
      updatedAt: "2026-12-14T00:00:00Z",
    });
    expect((await repo.list(id))[0].updatedAt).toBe("2026-12-14T00:00:00Z");
    expect(await repo.list("other")).toEqual([]);
    expect(
      await repo.update("other", id, { stage: "offer" }, record.updatedAt),
    ).toBeNull();
    expect(
      await repo.update(id, id, { stage: "offer" }, record.updatedAt),
    ).toBeTruthy();
    const copy = await repo.list(id);
    copy[0].company = "Changed";
    expect((await repo.list(id))[0].company).toBe("Example");
  });
});

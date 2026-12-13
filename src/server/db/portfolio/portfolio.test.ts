// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SupabasePortfolioRepository, MemoryPortfolioRepository } from "./index";
const owner = "aaaaaaaa-0000-4000-8000-000000000001";
const item = {
  id: owner,
  kind: "add-evidence" as const,
  title: "Clarify SQL",
  rationale: "Unknown is not a gap",
  skillNames: ["SQL"],
  estimatedHours: 2,
};
function fake(data: unknown, error: unknown = null) {
  const calls: unknown[][] = [];
  const builder: unknown = new Proxy(
    {},
    {
      get(_, prop: string) {
        if (prop === "then") return (resolve: (x: unknown) => unknown) => resolve({ data, error });
        return (...args: unknown[]) => {
          calls.push([prop, ...args]);
          return builder;
        };
      },
    },
  );
  const client = {
    from: (table: string) => {
      calls.push(["from", table]);
      return builder;
    },
  } as unknown as SupabaseClient;
  return { client, calls };
}
describe("portfolio persistence (Supabase mocked only)", () => {
  it("maps data and filters every read on the session owner", async () => {
    const rec = fake([
      {
        id: owner,
        kind: item.kind,
        title: item.title,
        rationale: item.rationale,
        skill_names: ["SQL"],
        project_id: null,
        estimated_hours: 2,
      },
    ]);
    expect(await new SupabasePortfolioRepository(rec.client, owner).list(owner)).toEqual([item]);
    expect(rec.calls).toContainEqual(["eq", "user_id", owner]);
    const projects = fake([{ id: owner, name: "Demo", skill_names: ["SQL"] }]);
    expect(await new SupabasePortfolioRepository(projects.client, owner).projects(owner)).toEqual([
      { id: owner, name: "Demo", skillNames: ["SQL"] },
    ]);
    expect(projects.calls).toContainEqual(["eq", "user_id", owner]);
  });
  it("writes owner from session, idempotently, and refuses mismatched callers", async () => {
    const f = fake([]);
    const repo = new SupabasePortfolioRepository(f.client, owner);
    await repo.save(owner, [item]);
    expect(f.calls).toContainEqual([
      "upsert",
      [
        {
          id: owner,
          user_id: owner,
          kind: item.kind,
          title: item.title,
          rationale: item.rationale,
          skill_names: ["SQL"],
          project_id: null,
          estimated_hours: 2,
        },
      ],
      { onConflict: "id", ignoreDuplicates: true },
    ]);
    await expect(repo.list("foreign")).rejects.toThrow("Session mismatch");
    await expect(repo.projects("foreign")).rejects.toThrow("Session mismatch");
    await expect(repo.save("foreign", [])).rejects.toThrow("Session mismatch");
  });
  it("rejects storage errors and malformed stored data", async () => {
    for (const [data, error] of [
      [null, {}],
      [{}, null],
      [[{}], null],
    ] as const) {
      const repo = new SupabasePortfolioRepository(fake(data, error).client, owner);
      await expect(repo.list(owner)).rejects.toThrow();
      await expect(repo.projects(owner)).rejects.toThrow();
    }
    await expect(
      new SupabasePortfolioRepository(fake(null, {}).client, owner).save(owner, [item]),
    ).rejects.toThrow();
  });
  it("memory returns copies, preserves existing saves and isolates projects", async () => {
    const repo = new MemoryPortfolioRepository();
    await repo.save(owner, [item]);
    await repo.save(owner, [{ ...item, title: "Overwrite" }]);
    const read = await repo.list(owner);
    read[0].title = "Changed";
    expect((await repo.list(owner))[0].title).toBe(item.title);
    expect(await repo.list("other")).toEqual([]);
    repo.seedProjects(owner, [{ id: owner, name: "Demo", skillNames: ["SQL"] }]);
    expect(await repo.projects("other")).toEqual([]);
  });
});

// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MemoryPlanRepository, SupabasePlanRepository } from "./index";
const id = "aaaaaaaa-0000-4000-8000-000000000001",
  itemId = "bbbbbbbb-0000-4000-8000-000000000001";
const plan = {
  id,
  hoursPerWeek: 4,
  weeks: 1,
  createdAt: "2026-12-13T00:00:00Z",
  items: [
    {
      id: itemId,
      title: "Practice",
      estimatedHours: 2,
      status: "todo" as const,
      dueDate: "2026-12-20",
    },
  ],
};
function fake(data: unknown, error: unknown = null) {
  const calls: unknown[][] = [];
  const b: unknown = new Proxy(
    {},
    {
      get(_, p: string) {
        if (p === "then") return (resolve: (v: unknown) => unknown) => resolve({ data, error });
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
      from: (t: string) => {
        calls.push(["from", t]);
        return b;
      },
      rpc: (...args: unknown[]) => {
        calls.push(["rpc", ...args]);
        return b;
      },
    } as unknown as SupabaseClient,
  };
}
describe("plan repositories", () => {
  it("maps scoped nested reads and uses session RPC/update filters", async () => {
    const f = fake([
      {
        id,
        hours_per_week: 4,
        weeks: 1,
        created_at: plan.createdAt,
        target_job_id: null,
        action_items: [
          {
            id: itemId,
            title: "Practice",
            estimated_hours: 2,
            status: "todo",
            due_date: "2026-12-20",
            position: 0,
          },
        ],
      },
    ]);
    const repo = new SupabasePlanRepository(f.client, id);
    expect(await repo.list(id)).toEqual([plan]);
    expect(f.calls).toContainEqual(["eq", "user_id", id]);
    await repo.create(id, plan);
    expect(f.calls).toContainEqual(["rpc", "create_action_plan", { p_plan: plan }]);
    await repo.updateItem(id, id, itemId, "done");
    expect(f.calls).toContainEqual(["eq", "plan_id", id]);
    expect(f.calls).toContainEqual(["eq", "id", itemId]);
  });
  it("rejects foreign callers, errors and malformed rows", async () => {
    const repo = new SupabasePlanRepository(fake(null, {}).client, id);
    await expect(repo.list("other")).rejects.toThrow();
    await expect(repo.create("other", plan)).rejects.toThrow();
    await expect(repo.updateItem("other", id, itemId, "done")).rejects.toThrow();
    await expect(repo.list(id)).rejects.toThrow();
    await expect(repo.create(id, plan)).rejects.toThrow();
    await expect(repo.updateItem(id, id, itemId, "done")).rejects.toThrow();
    for (const data of [[{}], [{ action_items: [null] }], [{ action_items: [] }]])
      await expect(new SupabasePlanRepository(fake(data).client, id).list(id)).rejects.toThrow();
    expect(
      await new SupabasePlanRepository(fake([]).client, id).updateItem(id, id, itemId, "done"),
    ).toBe(false);
  });
  it("isolates memory and updates only the selected task", async () => {
    const repo = new MemoryPlanRepository();
    await repo.create(id, plan);
    expect(await repo.list("other")).toEqual([]);
    expect(await repo.updateItem("other", id, itemId, "done")).toBe(false);
    expect(await repo.updateItem(id, id, itemId, "done")).toBe(true);
    const copy = await repo.list(id);
    expect(copy[0].items[0].status).toBe("done");
    copy[0].items = [];
    expect((await repo.list(id))[0].items).toHaveLength(1);
  });
});

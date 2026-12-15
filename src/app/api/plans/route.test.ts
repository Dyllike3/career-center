// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";
vi.mock("next/headers", () => cookiesMock);
import { GET, POST } from "./route";
import { GET as ITEMS, POST as UPDATE } from "./[id]/items/route";
import { DEV_SESSION_COOKIE, getCurrentUser } from "@/server/auth";
import { memoryPortfolio, resetPortfolio } from "@/server/db/portfolio";
import { memoryPlans, resetPlans } from "@/server/db/plans";
import { resetMemoryJobs } from "@/server/db/jobs/memory";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const input = { recommendationIds: [id], hoursPerWeek: 4, weeks: 3, startDate: "2026-12-14" };
const req = (body: unknown, type = "application/json") =>
  new Request("http://localhost/api/plans", {
    method: "POST",
    headers: { "content-type": type },
    body: JSON.stringify(body),
  });
const get = () => GET(new Request("http://localhost/api/plans"));
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
async function seed() {
  cookieJar.set(DEV_SESSION_COOKIE, "planner@example.com");
  const user = (await getCurrentUser())!;
  await memoryPortfolio().save(user.id, [
    {
      id,
      kind: "new-project",
      title: "Practice SQL",
      rationale: "Confirmed",
      skillNames: ["SQL"],
      estimatedHours: 10,
    },
  ]);
  return user;
}
describe("planner routes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    cookieJar.clear();
    resetPlans();
    resetPortfolio();
    resetMemoryJobs();
  });
  it("requires auth on every route", async () => {
    expect((await get()).status).toBe(401);
    expect((await POST(req(input))).status).toBe(401);
    expect((await ITEMS(new Request("http://localhost"), ctx(id))).status).toBe(401);
    expect((await UPDATE(req({}), ctx(id))).status).toBe(401);
  });
  it("creates full budgeted work, persists status, and isolates two users", async () => {
    await seed();
    const created = await POST(req({ ...input, userId: "forged" }));
    expect(created.status).toBe(201);
    const plan = (await created.json()).data;
    expect(plan.items.map((i: { estimatedHours: number }) => i.estimatedHours)).toEqual([4, 4, 2]);
    expect((await (await get()).json()).data).toHaveLength(1);
    expect((await ITEMS(new Request("http://localhost"), ctx(plan.id))).status).toBe(200);
    const update = await UPDATE(
      req({ itemId: plan.items[0].id, status: "done", estimatedHours: 999 }),
      ctx(plan.id),
    );
    expect(update.status).toBe(200);
    expect((await update.json()).data.items[0]).toMatchObject({
      status: "done",
      estimatedHours: 4,
    });
    cookieJar.set(DEV_SESSION_COOKIE, "bob.planner@example.com");
    expect((await (await get()).json()).data).toEqual([]);
    expect((await ITEMS(new Request("http://localhost"), ctx(plan.id))).status).toBe(404);
    expect(
      (await UPDATE(req({ itemId: plan.items[0].id, status: "done" }), ctx(plan.id))).status,
    ).toBe(404);
    expect((await POST(req(input))).status).toBe(404);
  });
  it("rejects overcapacity, invalid inputs/references and foreign items without writes", async () => {
    await seed();
    expect((await POST(req({ ...input, weeks: 2 }))).status).toBe(400);
    expect((await POST(req({ ...input, targetJobId: id }))).status).toBe(404);
    expect((await POST(req({}))).status).toBe(400);
    expect((await (await get()).json()).data).toEqual([]);
    const plan = (await (await POST(req(input))).json()).data;
    expect((await UPDATE(req({ itemId: id, status: "done" }), ctx(plan.id))).status).toBe(404);
    expect(
      (await UPDATE(req({ itemId: plan.items[0].id, status: "bad" }), ctx(plan.id))).status,
    ).toBe(400);
    expect((await ITEMS(new Request("http://localhost"), ctx("bad"))).status).toBe(404);
  });
  it("rejects bad transport and hides storage internals", async () => {
    await seed();
    expect((await POST(req({}, "text/plain"))).status).toBe(415);
    expect(
      (
        await POST(
          new Request("http://localhost", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{",
          }),
        )
      ).status,
    ).toBe(400);
    expect((await POST(req("x".repeat(131073)))).status).toBe(413);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(memoryPlans(), "create").mockRejectedValue(Error("private failure"));
    const res = await POST(req(input));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("private failure");
  });
});
